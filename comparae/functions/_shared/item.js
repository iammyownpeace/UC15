import { catalogs, bookCode, catalogData, imageFor, parseProducts } from "./vtex.js";
import { gtin, text, validPrice } from "./identity.js";
import { jsonResponse } from "./mercadolivre.js";
const ttl = 900000,
  cache = new Map(),
  backoff = new Map(),
  rates = new Map();
let active = 0,
  reset = 0;
export function productIndex(products) {
  const result = new Map();
  for (const p of products) {
    if (p.cat === "delivery") continue;
    const listings = [];
    for (const o of p.offers) {
      const u = new URL(o.url),
        sku = u.searchParams.get("skuId");
      const store = catalogs.find((c) => c.name === o.store && c.host === u.hostname);
      const code = gtin(o.ean || o.gtin) || o.ean || "";
      if (!store || !sku || !/^\d+$/.test(sku) || (!code && !o.seller && p.id !== "cea-" + sku)) continue;
      const seller = o.seller || o.sellerId;
      const merchant = o.merchant || o.note?.match(/^Vendido por (.+)$/)?.[1];
      listings.push({ sku, store, url: o.url, code, seller, merchant });
    }
    if (listings.length) result.set(p.id, listings);
  }
  return result;
}
export async function inspectOffer(ref, signal) {
  const { store, sku, code, url } = ref;
  const u = new URL(url);
  const data = await catalogData(
    new URL("/api/catalog_system/pub/products/search?fq=skuId:" + sku, u.origin),
    signal,
  );
  const product = data.find((p) => "/" + encodeURIComponent(p.linkText) + "/p" === u.pathname);
  const variant = product?.items?.find((i) => i.itemId === sku);
  if (!variant || (code && (gtin(variant.ean) || bookCode(product) || variant.ean) !== code)) return null;
  const sellers = (variant.sellers || []).filter((s) =>
    ref.seller
      ? s.sellerId === ref.seller
      : ref.merchant
        ? text(s.sellerName, 100) === ref.merchant
        : variant.sellers.length === 1,
  );
  if (sellers.length !== 1) return null;
  const vendor = sellers[0],
    sale = vendor.commertialOffer;
  const checkedAt = new Date().toISOString();
  if (sale?.IsAvailable === false || sale?.AvailableQuantity === 0)
    return { url, price: null, available: false, checkedAt };
  const offer = parseProducts([{ ...product, items: [{ ...variant, sellers: [vendor] }] }], store)[0];
  if (!offer || offer.url !== url) return null;
  const photos = (variant.images || [])
    .slice(0, 6)
    .map((image) => imageFor({ images: [image] }, store.cdn)?.replace("-180-180/", "-800-800/"))
    .filter(Boolean);
  const fields = {};
  for (const key of [
    ...(Array.isArray(variant.variations) ? variant.variations : []),
    ...(Array.isArray(product.allSpecifications) ? product.allSpecifications : []),
  ]) {
    if (
      !/^(?:cor|tamanho|voltagem|tensão|capacidade|material|composição|armazenamento|memória ram|memória interna|peso|marca|modelo|fabricante|dimensões|autor|editora|isbn|tipo de tela|sistema operacional|gênero|plataforma|resolução|garantia|faixa etária|largura|altura|profundidade|quantidade|volume|conectividade|processador)$/i.test(
        key,
      )
    )
      continue;
    const values = variant[key] ?? product[key];
    const value = Array.isArray(values) ? text(values.join(", "), 135) : text(values, 135);
    if (value && !/[<>]/.test(value)) fields[key] = value;
    if (Object.keys(fields).length === 14) break;
  }
  return {
    url,
    price: offer.price,
    checkedAt,
    available: true,
    merchant: offer.seller,
    sellerId: offer.sellerId,
    brand: offer.brand,
    model: offer.model,
    mpn: offer.mpn,
    listPrice: offer.listPrice,
    rating: offer.rating,
    photos,
    fields,
  };
}
async function cached(ref) {
  const now = Date.now(),
    key = ref.url,
    prev = cache.get(key);
  if (prev?.expires > now) return prev.task;
  if ((backoff.get(ref.store.name) || 0) > now || active >= 24) return null;
  const row = { expires: now + ttl };
  active++;
  row.task = inspectOffer(ref, AbortSignal.timeout(6300))
    .then((v) => {
      if (!v) row.expires = now + 60000;
      return v;
    })
    .catch((e) => {
      if (e.cooldown) backoff.set(ref.store.name, Date.now() + e.cooldown);
      row.expires = now + 30000;
      return null;
    })
    .finally(() => {
      active--;
    });
  if (cache.size >= 480) cache.delete(cache.keys().next().value);
  cache.set(key, row);
  return row.task;
}
export function readShipping(payload, sku, seller, price) {
  const item = payload?.items?.[0];
  if (
    item?.id !== sku ||
    String(item.seller) !== seller ||
    item.quantity !== 1 ||
    item.sellingPrice !== Math.round(price * 100)
  )
    return null;
  const methods = payload.logisticsInfo?.find((i) => i.itemIndex === 0)?.slas;
  if (!Array.isArray(methods)) return null;
  const option = methods
    .filter(
      (s) =>
        s.deliveryChannel === "delivery" &&
        Number.isSafeInteger(s.price) &&
        s.price >= 0 &&
        s.price <= 10000000,
    )
    .sort((a, b) => a.price - b.price)[0];
  if (!option) return null;
  const estimate = String(option.shippingEstimate || "").match(/^(\d+)(bd|d|h|m)$/);
  return {
    cost: option.price / 100,
    method: text(option.name, 80),
    duration: estimate
      ? estimate[1] +
        " " +
        {
          bd: estimate[1] === "1" ? "dia útil" : "dias úteis",
          d: estimate[1] === "1" ? "dia" : "dias",
          h: "h",
          m: "min",
        }[estimate[2]]
      : null,
  };
}
async function shipping(ref, offer, cep) {
  if (!offer?.available || !validPrice(offer.price) || !cep || active >= 24) return null;
  active++;
  try {
    const r = await fetch("https://" + ref.store.host + "/api/checkout/pub/orderForms/simulation", {
      method: "POST",
      redirect: "manual",
      signal: AbortSignal.timeout(4800),
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({
        items: [{ id: ref.sku, quantity: 1, seller: offer.sellerId }],
        country: "BRA",
        postalCode: cep,
      }),
    });
    if (r.status === 429)
      backoff.set(
        ref.store.name,
        Date.now() + Math.max(60000, Number(r.headers.get("retry-after")) * 1000 || 0),
      );
    if (!r.ok || !r.body || !r.headers.get("content-type")?.includes("application/json")) {
      await r.body?.cancel();
      return null;
    }
    const reader = r.body.getReader(),
      decoder = new TextDecoder();
    let raw = "",
      n = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      n += value.length;
      if (n > 512000) {
        await reader.cancel();
        return null;
      }
      raw += decoder.decode(value, { stream: true });
    }
    return readShipping(JSON.parse(raw + decoder.decode()), ref.sku, offer.sellerId, offer.price);
  } catch {
    return null;
  } finally {
    active--;
  }
}
export async function refreshProduct(index, id, cep = "") {
  const refs = (await index.get(id)) || [];
  const all = await Promise.all(
    refs.slice(0, 6).map(async (ref) => {
      const offer = await cached(ref);
      if (!offer) return null;
      const freight =
        cep && !(backoff.get(ref.store.name) > Date.now()) ? await shipping(ref, offer, cep) : null;
      return { ...offer, id, store: ref.store.name, shipping: freight };
    }),
  );
  return all.filter(Boolean);
}
export async function itemRequest(request, index, record) {
  const url = new URL(request.url);
  if (
    request.method !== "POST" ||
    request.headers.get("origin") !== url.origin ||
    request.headers.get("sec-fetch-site") === "cross-site"
  )
    return jsonResponse({ error: "origin" }, 403);
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json")
    return jsonResponse({ error: "type" }, 415);
  if (Date.now() > reset) {
    rates.clear();
    reset = Date.now() + 60000;
  }
  const key = request.headers.get("cf-connecting-ip") || "local";
  if ((rates.get(key) || 0) >= 50 || rates.size >= 4096) return jsonResponse({ error: "limit" }, 429);
  rates.set(key, (rates.get(key) || 0) + 1);
  const reader = request.body?.getReader();
  if (!reader) return jsonResponse({ error: "body" }, 400);
  let body = "",
    size = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > 512) {
      await reader.cancel();
      return jsonResponse({ error: "size" }, 413);
    }
    body += new TextDecoder().decode(value);
  }
  let ids, cep;
  try {
    ({ ids, cep = "" } = JSON.parse(body));
  } catch {
    return jsonResponse({ error: "body" }, 400);
  }
  if (
    !Array.isArray(ids) ||
    ids.length < 1 ||
    ids.length > (cep ? 1 : 4) ||
    typeof cep !== "string" ||
    (cep && !/^\d{8}$/.test(cep)) ||
    ids.some((id) => typeof id !== "string" || !index.has(id))
  )
    return jsonResponse({ error: "input" }, 400);
  const results = (await Promise.all([...new Set(ids)].map((id) => refreshProduct(index, id, cep)))).flat();
  if (results.length)
    await record(results.map(({ id, url, price, checkedAt }) => ({ id, url, price, checkedAt })));
  return jsonResponse({ results });
}
