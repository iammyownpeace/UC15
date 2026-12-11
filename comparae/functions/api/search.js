import { jsonResponse, integrationReady } from "../_shared/mercadolivre.js";
import { searchMercadoLivre } from "../_shared/meli-search.js";

const stores = [
  ["Webcontinental", "www.webcontinental.com.br"],
  ["Bemol", "www.bemol.com.br"],
  ["Le Biscuit", "www.lebiscuit.com.br"],
  ["Drogaria São Paulo", "www.drogariasaopaulo.com.br", ["pharmacy", "beauty", "baby"]],
  ["Drogarias Pacheco", "www.drogariaspacheco.com.br", ["pharmacy", "beauty", "baby"]],
  ["Pague Menos", "www.paguemenos.com.br", ["pharmacy", "beauty", "baby"]],
  ["Cobasi", "www.cobasi.com.br", ["pets"]],
  ["C&A", "www.cea.com.br", ["fashion", "sports"]],
  ["Ri Happy", "www.rihappy.com.br", ["baby", "toys", "technology"]],
  ["Livrarias Curitiba", "www.livrariascuritiba.com.br", ["books"]],
];

function gtin(value) {
  const digits = String(value || "");
  if (!/^(?:\d{8}|\d{12,14})$/.test(digits) || /^(\d)\1+$/.test(digits)) return "";
  const code = digits.padStart(14, "0");
  const sum = [...code].reduce((sum, digit, i) => sum + Number(digit) * (i % 2 ? 1 : 3), 0);
  return sum % 10 === 0 ? code : "";
}

async function searchStore([source, host], query) {
  const url = new URL("/api/catalog_system/pub/products/search/", "https://" + host);
  url.search = "?ft=" + encodeURIComponent(query) + "&_from=0&_to=11";
  const response = await fetch(url, { signal: AbortSignal.timeout(8000), headers: { Accept: "application/json" } });
  if (!response.ok) throw Error("catalog_unavailable");
  const products = await response.json();
  if (!Array.isArray(products)) throw Error("invalid_catalog");
  const offers = [];
  for (const product of products) {
    if (!product.linkText || !product.productName) continue;
    for (const sku of product.items || []) {
      for (const vendor of sku.sellers || []) {
        const offer = vendor.commertialOffer;
        if (!offer?.IsAvailable || !(offer.AvailableQuantity > 0) || !Number.isFinite(offer.Price) || offer.Price <= 0) continue;
        const link = new URL("/" + encodeURIComponent(product.linkText) + "/p", url.origin);
        link.searchParams.set("skuId", sku.itemId);
        offers.push({
          source, seller: vendor.sellerName, title: sku.nameComplete || [product.productName, sku.name].filter(Boolean).join(" · "),
          id: host + ":" + sku.itemId + ":" + vendor.sellerId, gtin: gtin(sku.ean),
          price: offer.Price, currency: "BRL", url: link.href, shipping: null, deliveredTotal: null,
          promotion: offer.ListPrice > offer.Price, originalPrice: offer.ListPrice > offer.Price ? offer.ListPrice : null,
        });
      }
    }
  }
  return offers;
}

export async function onRequestPost(context) {
  const { request, env } = context;
  let body;
  try {
    const raw = await request.text();
    if (raw.length > 2048) return jsonResponse({ error: "invalid_query" }, 413);
    body = JSON.parse(raw);
  } catch { return jsonResponse({ error: "invalid_query" }, 400); }
  const query = typeof body?.q === "string" ? body.q.trim() : "";
  const cep = typeof body?.cep === "string" ? body.cep.replace(/\D/g, "") : "";
  if (query.length < 2 || query.length > 100 || (cep && !/^\d{8}$/.test(cep))) return jsonResponse({ error: "invalid_query" }, 400);

  const selected = stores.filter(([, , categories]) => !categories || body.category === "general" || !body.category || categories.includes(body.category));
  const sources = selected.map(([name]) => name);
  const jobs = selected.map(store => searchStore(store, query));
  if (integrationReady(env)) {
    sources.push("Mercado Livre");
    const meliRequest = new Request(request.url, { method: "POST", body: JSON.stringify({ q: query, cep }) });
    jobs.push(searchMercadoLivre({ ...context, request: meliRequest }).then(async response => {
      if (!response.ok) throw Error("catalog_unavailable");
      return (await response.json()).items.map(item => ({ ...item, source: "Mercado Livre" }));
    }));
  }

  const results = await Promise.allSettled(jobs);
  const unavailable = sources.filter((_, i) => results[i].status === "rejected");
  if (unavailable.length === sources.length) return jsonResponse({ error: "catalogs_unavailable", unavailable }, 502);
  const items = results.flatMap(result => result.status === "fulfilled" ? result.value : []);
  items.sort((a,b) => (a.deliveredTotal ?? Infinity) - (b.deliveredTotal ?? Infinity) || a.price - b.price);
  return jsonResponse({ fetchedAt: new Date().toISOString(), destinationCep: cep || null, sources, unavailable, items });
}
