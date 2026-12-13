import { commercial, commercialSQL } from "./functions/_shared/partners.js";
import { itemRequest, productIndex, refreshProduct } from "./functions/_shared/item.js";
import { onRequestPost } from "./functions/api/search.js";
import { onRequestGet } from "./functions/api/prices.js";
import products from "./components/products.json";
import { assets, headers, ids, lookup } from "./bundle.js";

const valid = new Set(ids),
  monitored = products.filter((p) => p.offers.some((o) => o.seller)).map((p) => p.id);
const canTrack = (id) => monitored.includes(id) || (valid.has(id) && /^(gtin-|cea-)/.test(id));
function decoded(blob) {
  const raw = atob(blob),
    bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}
const index = productIndex(products),
  partitions = new Map();
const refs = {
  has: canTrack,
  async get(id) {
    if (index.has(id)) return index.get(id);
    const key = id.slice(-2);
    if (!partitions.has(key)) {
      const stream = new Blob([decoded(lookup[key])]).stream().pipeThrough(new DecompressionStream("gzip"));
      const rows = await new Response(stream).json();
      const parts = rows.map(([id, cat, offers]) => ({
        id,
        cat,
        offers: offers.map(([store, url, sellerId, note]) => ({
          store,
          url,
          sellerId,
          note,
          gtin: id.startsWith("gtin-") ? id.slice(5) : undefined,
        })),
      }));
      if (partitions.size >= 10) partitions.delete(partitions.keys().next().value);
      partitions.set(key, productIndex(parts));
    }
    return partitions.get(key).get(id);
  },
};
const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "private,no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
function error(message, status = 400) {
  throw Object.assign(Error(message), { status });
}
const base = () => ({
  name: "Visitante",
  theme: "light",
  interested: false,
  favorites: [],
  alerts: [],
  searches: [],
  notices: [],
});
async function accounts(request, env) {
  const owner = request.headers.get("oai-authenticated-user-id");
  const config = { hosted: true, monitored, mailEnabled: false, ai: false };
  if (!owner)
    return request.method === "GET"
      ? json({ ...config, user: null })
      : json({ error: "Entre com sua conta." }, 401);
  const find = () => env.DB.prepare("SELECT data,revision FROM members WHERE owner=?").bind(owner).first();
  const row = await find();
  const data = row ? JSON.parse(row.data) : base();
  const email = request.headers.get("oai-authenticated-user-email") || "";
  if (!row) data.name = email.split("@")[0].slice(0, 50) || "Visitante";
  const previous = JSON.stringify(data);
  let body = {};
  if (request.method === "POST") {
    if (
      request.headers.get("origin") !== new URL(request.url).origin ||
      !request.headers.get("content-type")?.startsWith("application/json")
    )
      error("Origem inválida.", 403);
    if (Number(request.headers.get("content-length")) > 2048) error("Requisição muito longa.", 413);
    const reader = request.body?.getReader();
    let bytes = 0,
      raw = "";
    if (!reader) error("Envie JSON.");
    const decoder = new TextDecoder();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > 2048) {
        await reader.cancel();
        error("Requisição muito longa.", 413);
      }
      raw += decoder.decode(value, { stream: true });
    }
    try {
      body = JSON.parse(raw + decoder.decode());
    } catch {
      error("Dados inválidos.");
    }
    const { action, product, enabled, term, target, name, theme } = body || {};
    if (["alert", "removeAlert", "favorite"].includes(action) && !valid.has(product))
      error("Produto inválido.");
    switch (action) {
      case "delete":
        if (body.confirmation !== "EXCLUIR") error("Confirme a exclusão.");
        await env.DB.prepare("DELETE FROM members WHERE owner=?").bind(owner).run();
        return json({ user: null });
      case "favorite":
        data.favorites = data.favorites.filter((x) => x !== product);
        if (enabled === true) {
          if (data.favorites.length >= 1000) error("Limite de mil favoritos.");
          data.favorites.unshift(product);
        }
        break;
      case "interest":
        data.interested = enabled === true;
        break;
      case "profile":
        if (
          typeof name !== "string" ||
          !name.trim() ||
          name.length > 60 ||
          !["light", "dark", "system"].includes(theme)
        )
          error("Revise o perfil.");
        data.name = name.trim();
        data.theme = theme;
        break;
      case "alert":
        if (!canTrack(product) || !Number.isInteger(target) || target < 1 || target > 1000000000)
          error("Confira a meta.");
        data.alerts = data.alerts.filter((a) => a.id !== product);
        data.alerts.push({ id: product, target, hit: false });
        break;
      case "removeAlert":
        data.alerts = data.alerts.filter((a) => a.id !== product);
        break;
      case "read":
        data.notices.forEach((n) => (n.seen = true));
        break;
      case "search":
        if (typeof term !== "string" || !term.trim() || term.length > 100) error("Busca inválida.");
        data.searches = [term, ...data.searches.filter((v) => v !== term)].slice(0, 10);
        break;
      case "clearSearches":
        data.searches = [];
        break;
      default:
        error("Ação inválida.");
    }
  }
  if (data.alerts.length) {
    const latest = await (await onRequestGet()).json();
    const extra = data.alerts.filter((a) => !monitored.includes(a.id));
    if (extra.length && (request.method === "GET" || body.action === "alert")) {
      // Prices are checked on demand in bounded groups.
      const start = (Math.floor(Date.now() / 900000) * 3) % extra.length;
      const rows =
        body.action === "alert"
          ? extra.filter((a) => a.id === body.product)
          : extra.concat(extra).slice(start, start + Math.min(extra.length, 3));
      const fresh = (await Promise.all(rows.map((a) => refreshProduct(refs, a.id)))).flat();
      if (fresh.length) {
        await record(env, { results: fresh });
        latest.results.push(...fresh);
      }
    }
    for (const alert of data.alerts) {
      const quote = latest.results
        .filter((o) => o.id === alert.id && o.price > 0)
        .sort((a, b) => a.price - b.price)[0];
      if (!quote) continue;
      const cents = Math.round(quote.price * 100);
      const store =
        quote.store ||
        products.find((i) => i.id === quote.id)?.offers.find((o) => o.url === quote.url)?.store;
      if (
        !alert.hit &&
        cents <= alert.target &&
        !data.notices.some((n) => n.product === quote.id && n.at === quote.checkedAt)
      ) {
        data.notices.unshift({
          id: (data.notices[0]?.id || 0) + 1,
          product: quote.id,
          at: quote.checkedAt,
          cents,
          store,
          url: quote.url,
          seen: false,
        });
        data.notices.length = Math.min(data.notices.length, 80);
      }
      alert.hit = cents <= alert.target;
    }
  }
  if (JSON.stringify(data) !== previous) {
    const saved = row
      ? await env.DB.prepare("UPDATE members SET data=?,revision=revision+1 WHERE owner=? AND revision=?")
          .bind(JSON.stringify(data), owner, row.revision)
          .run()
      : await env.DB.prepare("INSERT OR IGNORE INTO members(owner,data) VALUES(?,?)")
          .bind(owner, JSON.stringify(data))
          .run();
    if (!saved.meta.changes) error("A conta mudou em outra aba. Atualize para continuar.", 409);
  }
  return json({ ...config, user: { ...data, id: owner, email, verified: true, admin: false, mail: false } });
}

let recorded;
async function record(env, snapshot) {
  const best = new Map();
  for (const o of snapshot.results) {
    if (o.price > 0 && (!best.has(o.id) || best.get(o.id).price > o.price)) best.set(o.id, o);
  }
  const jobs = Array.from(best.values(), (o) =>
    env.DB.prepare("INSERT OR IGNORE INTO readings(id,at,cents) VALUES (?,?,?)").bind(
      o.id,
      Math.floor(Date.parse(o.checkedAt) / 900000) * 900000,
      Math.round(o.price * 100),
    ),
  );
  if (jobs.length) await env.DB.batch(jobs);
}
async function api(request, url, env, ctx) {
  if (url.pathname === "/api/comercial")
    return commercial(request, env.PARTNER_SECRET, {
      click: (...args) =>
        env.DB.prepare(commercialSQL.click)
          .bind(...args)
          .run(),
      convert: (...args) =>
        env.DB.prepare(commercialSQL.convert)
          .bind(...args)
          .run(),
      report: async () => (await env.DB.prepare(commercialSQL.report).all()).results,
    });
  if (url.pathname === "/api/item") return itemRequest(request, refs, (results) => record(env, { results }));
  if (url.pathname === "/api/search" && request.method === "POST") return onRequestPost({ request, env: {} });
  if (url.pathname === "/api/account" && ["GET", "POST"].includes(request.method))
    return accounts(request, env);
  if (request.method !== "GET") return json({ error: "Recurso indisponível." }, 404);
  if (url.pathname === "/api/prices") {
    const data = await (await onRequestGet()).json();
    if (data.results.length && recorded !== data.results[0].checkedAt) {
      recorded = data.results[0].checkedAt;
      ctx.waitUntil(
        record(env, data).catch(() => {
          recorded = undefined;
        }),
      );
    }
    return json(data);
  }
  if (url.pathname === "/api/history") {
    const id = url.searchParams.get("id"),
      days = Number(url.searchParams.get("days"));
    if (!valid.has(id) || ![7, 30, 90, 180, 365].includes(days)) error("Consulta inválida.");
    if (!canTrack(id)) return json({ monitored: false, points: [] });
    const result = await env.DB.prepare("SELECT at,cents FROM readings WHERE id=? AND at>? ORDER BY at")
      .bind(id, Date.now() - days * 86400000)
      .all();
    return json({
      monitored: true,
      points: result.results.map((p) => ({ at: new Date(p.at).toISOString(), cents: p.cents })),
    });
  }
  return json({ error: "Recurso indisponível." }, 404);
}

export default {
  async fetch(req, env, ctx) {
    const u = new URL(req.url);
    try {
      if (u.pathname.startsWith("/api/")) return await api(req, u, env, ctx);
      if (!["GET", "HEAD"].includes(req.method)) return new Response(null, { status: 405 });
      let path = u.pathname.replace(/\/$/, "/index.html");
      if (/^\/produto\/[\w-]+$/.test(path) && valid.has(path.split("/")[2]))
        return Response.redirect(u.origin + path + "/", 308);
      if (/^\/produto\/[\w-]+\/index.html$/.test(path) && valid.has(path.split("/")[2]) && !assets[path])
        path = "/index.html";
      if (!Object.hasOwn(assets, path)) {
        if (Object.hasOwn(assets, path + "/index.html")) return Response.redirect(u.origin + path + "/", 308);
        return new Response(
          '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Comparaê</title><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/css/storefront.css"><main class="page-width inner"><h1>Página não encontrada</h1><a class="primary" href="/produtos/">Ver catálogo</a></main></html>',
          { status: 404, headers: { ...headers, "content-type": "text/html;charset=utf-8" } },
        );
      }
      const [type, compressed, blob] = assets[path];
      const h = {
        ...headers,
        "Content-Type": type,
        "Cache-Control": path.startsWith("/assets/") ? "public, max-age=300" : "no-cache",
      };
      if (req.method === "HEAD") return new Response(null, { headers: h });
      const bytes = decoded(blob);
      return new Response(
        compressed ? new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip")) : bytes,
        { headers: h },
      );
    } catch (e) {
      return json({ error: e.status ? e.message : "Recurso temporariamente indisponível." }, e.status || 503);
    }
  },
};
