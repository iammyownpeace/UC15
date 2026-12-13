import approved from "./approved.json" with { type: "json" };
import { gtin, text, validPrice } from "./identity.js";
import { jsonResponse } from "./mercadolivre.js";

// Only advertisers with a documented program can be explicitly opted in by the publisher.
// A public profile alone is not access. The build ships an empty feed by default.
export const advertisers = {
  79926: ["adidas", "www.adidas.com.br"],
  17652: ["Nike", "www.nike.com.br"],
  17806: ["Centauro", "www.centauro.com.br"],
  17697: ["Dafiti", "www.dafiti.com.br"],
  17729: ["KaBuM!", "www.kabum.com.br"],
  17590: ["Fast Shop", "site.fastshop.com.br"],
  25539: ["Samsung", "www.samsung.com"],
  70754: ["Camicado", "www.camicado.com.br"],
  70694: ["Renner", "www.lojasrenner.com.br"],
  17777: ["Mobly", "www.mobly.com.br"],
  86589: ["Riachuelo", "www.riachuelo.com.br"],
};
export function fromAwin(input, advertiser, checkedAt) {
  if (input.error) throw Error("Feed incompleto");
  const record = input.product_basic || input;
  if (input.meta?.advertiser_id && String(input.meta.advertiser_id) !== advertiser) return;
  if (
    !Object.hasOwn(advertisers, advertiser) ||
    record.availability !== "in_stock" ||
    record.condition !== "new"
  )
    return;
  const [source, host] = advertisers[advertiser];
  const parse = (v) =>
    typeof v === "string" && /^\d{1,8}(\.\d{1,2})? BRL$/.test(v) ? Number(v.split(" ")[0]) : null;
  const list = parse(record.price),
    sale = parse(record.sale_price);
  const code = gtin(record.gtin),
    title = text(record.title, 220),
    id = text(String(record.id || ""), 95);
  if (!validPrice(list) || !code || !title || !id || !record.link) return;
  let link;
  try {
    link = new URL(record.link);
  } catch {
    return;
  }
  if (
    link.protocol !== "https:" ||
    link.username ||
    link.password ||
    link.port ||
    link.pathname === "/" ||
    link.hostname !== host
  )
    return;
  if (source === "Samsung" && !link.pathname.startsWith("/br/")) return;
  const [start, end] = String(record.sale_price_effective_date || "")
    .split("/")
    .map(Date.parse);
  const stamp = Date.parse(checkedAt);
  const price = validPrice(sale) && sale < list && start <= stamp && end >= stamp ? sale : list;
  const expires = Math.min(stamp + 86400000, price === sale && sale < list ? end : Infinity);
  return {
    id: "awin:" + advertiser + ":" + id,
    source,
    seller: source,
    title,
    price,
    currency: "BRL",
    listPrice: price < list ? list : null,
    checkedAt,
    expires,
    available: true,
    condition: "new",
    gtin: code,
    brand: text(record.brand),
    model: text(record.model),
    mpn: text(record.mpn),
    size: text(record.size),
    color: text(record.color),
    shipping: null,
    deliveredTotal: null,
    url: link.href,
    affiliate: true,
    advertiser,
  };
}
export function createPartnerProviders(entries = approved, now = Date.now) {
  const groups = new Map();
  for (const item of entries) {
    if (item.expires <= now() || !Object.hasOwn(advertisers, item.advertiser)) continue;
    if (!groups.has(item.source)) groups.set(item.source, []);
    groups.get(item.source).push(item);
  }
  const norm = (s) =>
    String(s)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  return [...groups].map(([name, rows]) => ({
    name,
    feed: true,
    async search({ query }) {
      const code = gtin(query);
      const terms = norm(query).split(/\s+/);
      return rows
        .filter(
          (i) =>
            i.expires > now() &&
            (code
              ? i.gtin === code
              : terms.every((t) => norm([i.title, i.brand, i.mpn].join(" ")).includes(t))),
        )
        .slice(0, 48);
    },
  }));
}

// Use the server's approved offer IDs. No user-supplied redirect, order details, IP or customer identity is stored.
const counts = new Map();
let reset = 0;
export async function commercial(request, secret, db, entries = approved) {
  const fail = (status = 400) => jsonResponse({ error: "invalid_event" }, status);
  if (!entries.length || request.method !== "POST") return fail(404);
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json") return fail(415);
  const reader = request.body?.getReader();
  if (!reader) return fail();
  let raw = "",
    size = 0;
  const decoder = new TextDecoder();
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > 1400) {
      await reader.cancel();
      return fail(413);
    }
    raw += decoder.decode(value, { stream: true });
  }
  let payload;
  try {
    payload = JSON.parse(raw + decoder.decode());
  } catch {
    return fail();
  }
  if (!payload || typeof payload !== "object") return fail();
  if (payload.action === "click") {
    if (request.headers.get("origin") !== new URL(request.url).origin) return fail(403);
    const offer = entries.find((i) => i.id === payload.id && i.expires > Date.now());
    if (!offer) return fail();
    if (Date.now() > reset) {
      reset = Date.now() + 60000;
      counts.clear();
    }
    const key = request.headers.get("cf-connecting-ip") || "local";
    if ((counts.get(key) || 0) >= 40 || counts.size >= 4096) return fail(429);
    counts.set(key, (counts.get(key) || 0) + 1);
    await db.click(offer.advertiser, new Date().toISOString().slice(0, 10));
    return jsonResponse({ ok: true });
  }
  const hex = request.headers.get("x-partner-signature") || "";
  if (
    !secret ||
    secret.length < 32 ||
    !/^[a-f0-9]{64}$/.test(hex) ||
    !Number.isSafeInteger(payload.at) ||
    Math.abs(payload.at - Date.now()) > 300000
  )
    return fail(403);
  const bytes = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    bytes.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["verify"],
  );
  if (
    !(await crypto.subtle.verify(
      "HMAC",
      key,
      Uint8Array.from(hex.match(/../g), (x) => parseInt(x, 16)),
      bytes.encode(raw),
    ))
  )
    return fail(403);
  if (payload.action === "report") return jsonResponse({ rows: await db.report() });
  const { action, advertiser, transaction, commission } = payload;
  if (
    action !== "conversion" ||
    !Object.hasOwn(advertisers, advertiser) ||
    typeof transaction !== "string" ||
    !/^[\w-]{1,96}$/.test(transaction) ||
    !Number.isSafeInteger(commission) ||
    commission < 0 ||
    commission > 100000000
  )
    return fail();
  await db.convert(advertiser, transaction, commission);
  return jsonResponse({ ok: true });
}
export const commercialSQL = {
  click:
    "INSERT INTO partner_clicks (advertiser,day,clicks) VALUES (?, ?, 1) ON CONFLICT(advertiser,day) DO UPDATE SET clicks=partner_clicks.clicks+1",
  convert:
    "INSERT INTO partner_sales (advertiser,transaction_id,commission) VALUES (?, ?, ?) ON CONFLICT(advertiser,transaction_id) DO NOTHING",
  report:
    "WITH ads AS (SELECT advertiser FROM partner_clicks UNION SELECT advertiser FROM partner_sales) SELECT advertiser, coalesce((SELECT sum(clicks) FROM partner_clicks c WHERE c.advertiser=ads.advertiser),0) AS clicks, (SELECT count(*) FROM partner_sales s WHERE s.advertiser=ads.advertiser) AS conversions, coalesce((SELECT sum(commission) FROM partner_sales s WHERE s.advertiser=ads.advertiser),0) AS cents FROM ads",
};
