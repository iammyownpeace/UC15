import { eligibleSeller, popularStore } from "../../js/retail.js";
import {createPartnerProviders} from "./partners.js";
import { vtexProviders } from "./vtex.js";
import { integrationReady } from "./mercadolivre.js";
import { searchMercadoLivre } from "./meli-search.js";
import { compareOffers } from "./identity.js";

export function providers(env) {
  const all=[...vtexProviders,...createPartnerProviders()].filter(p=>popularStore(p.name));
  if (!integrationReady(env)) return all;
  return [
    ...all,
    {
      name: "Mercado Livre",
      personalized: true,
      async search({ query, cep, signal }) {
        const result = await searchMercadoLivre({ query, cep, env, signal });
        if (!result.ok) throw Error("marketplace_unavailable");
        return (await result.json()).items.map((item) => ({ ...item, source: "Mercado Livre" }));
      },
    },
  ];
}

// Public results only. Keep failures brief, coalesce equal reads and bound memory per isolate.
export function createSearch({
  ttl = 120000,
  timeout = 6400,
  capacity = 120,
  maxActive = 36,
  now = Date.now,
} = {}) {
  const cache = new Map();
  const paused = new Map();
  let active = 0;
  async function lookup(provider, key, args) {
    if (!provider.personalized) {
      const cached = cache.get(key);
      if (cached && cached.expires > now()) return cached.job;
      cache.delete(key);
    }
    if (paused.get(provider.name) > now()) throw Error("provider_rate_limit");
    if (active >= maxActive) throw Error("busy");
    active++;
    const controller = new AbortController();
    let timer;
    const task = Promise.resolve().then(() =>
      provider.search({
        query: args.query,
        cep: provider.personalized ? args.cep : "",
        signal: controller.signal,
      }),
    );
    const deadline = new Promise((_, reject) => {
      timer = setTimeout(() => {
        controller.abort();
        reject(Error("timeout"));
      }, timeout);
    });
    const entry = { expires: now() + ttl };
    entry.job = Promise.race([task, deadline])
      .then((items) => {
        if (!Array.isArray(items)) throw Error("invalid_response");
        const checkedAt = new Date(now()).toISOString();
        return items.map((item) => provider.feed?item:({ ...item, checkedAt }));
      })
      .catch((error) => {
        if (Number.isFinite(error?.cooldown)) paused.set(provider.name, now() + error.cooldown);
        entry.expires = now() + 5000;
        throw error;
      })
      .finally(() => {
        clearTimeout(timer);
        active--;
      });
    if (!provider.personalized) {
      if (cache.size >= capacity) cache.delete(cache.keys().next().value);
      cache.set(key, entry);
    }
    return entry.job;
  }
  return async function search(all, { query, category, cep }) {
    const selected = all.filter(
      (p) => !p.categories || category === "general" || p.categories.includes(category),
    );
    const sources = selected.map((p) => p.name);
    for (const [key, row] of cache) if (row.expires <= now()) cache.delete(key);
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(query));
    const hash = Array.from(new Uint8Array(digest)).join(".");
    const results = await Promise.allSettled(
      selected.map((p) => lookup(p, p.name + ":" + hash, { query, cep })),
    );
    const unavailable = sources.filter((_, i) => results[i].status === "rejected");
    const items = compareOffers(
      results.flatMap((r) => (r.status === "fulfilled" ? r.value.filter(i=>eligibleSeller(i.seller) && (!i.expires||i.expires>now())) : [])),
      query,
    );
    return { sources, unavailable, items, fetchedAt: new Date(now()).toISOString() };
  };
}
export const search = createSearch();
