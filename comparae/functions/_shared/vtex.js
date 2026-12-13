import { gtin, text, validPrice } from "./identity.js";

const health = ["pharmacy", "beauty", "baby"];
const stores = [
  ["Webcontinental", "www.webcontinental.com.br", "lojawebcontinental"],
  ["Bemol", "www.bemol.com.br", "bemol"],
  ["Drogaria São Paulo", "www.drogariasaopaulo.com.br", "drogariasp", health],
  ["Drogarias Pacheco", "www.drogariaspacheco.com.br", "drogariaspacheco", health],
  ["Pague Menos", "www.paguemenos.com.br", "paguemenos", health],
  ["Drogaria Venancio", "www.drogariavenancio.com.br", "drogariavenancio", health],
  ["Cobasi", "www.cobasi.com.br", "cobasi", ["pets"]],
  ["C&A", "www.cea.com.br", "cea", ["fashion", "sports"]],
  ["Ri Happy", "www.rihappy.com.br", "rihappy", ["baby", "toys", "technology"]],
  ["Livrarias Curitiba", "www.livrariascuritiba.com.br", "livrariascuritiba", ["books"]],
];
const list = (a, max) => (Array.isArray(a) ? a.slice(0, max) : []);
const field = (value) => text(Array.isArray(value) ? value[0] : value, 64);
const identifier = (v) => typeof v === "string" && /^[a-z0-9_.-]{1,90}$/i.test(v);

export async function catalogData(url, signal) {
  const response = await fetch(url, {
    credentials: "omit",
    redirect: "error",
    signal,
    headers: { accept: "application/json" },
  });
  if (
    !response.ok ||
    !response.body ||
    !/^application\/json\b/i.test(response.headers.get("Content-Type") || "")
  ) {
    await response.body?.cancel();
    const error = Error("catalog_unavailable");
    if (response.status === 429) {
      const retry = response.headers.get("retry-after");
      error.cooldown = Math.max(60000, Number(retry) * 1000 || Date.parse(retry) - Date.now() || 60000);
    }
    throw error;
  }
  const reader = response.body.getReader(),
    decoder = new TextDecoder();
  let size = 0,
    raw = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 4 * 1024 * 1024) {
      await reader.cancel();
      throw Error("response_too_large");
    }
    raw += decoder.decode(value, { stream: true });
  }
  const products = JSON.parse(raw + decoder.decode());
  if (!Array.isArray(products)) throw Error("invalid_catalog");
  return products;
}

function imageFor(item, cdn) {
  try {
    const img = new URL(item.images[0].imageUrl);
    if (
      img.origin !== "https://" + cdn + ".vteximg.com.br" ||
      img.username ||
      img.password ||
      !/^\/arquivos\/ids\/\d+\/[^/]+\.(png|webp|jpe?g|avif)$/i.test(img.pathname)
    )
      return null;
    return img.origin + img.pathname.replace(/\/ids\/(\d+)\//, "/ids/$1-180-180/");
  } catch {
    return null;
  }
}

export function parseProducts(data, { name: source, host, cdn }) {
  const offers = [];
  for (const p of list(data, 12)) {
    if (
      !text(p?.productName) ||
      typeof p.linkText !== "string" ||
      !/^[\p{L}\p{N}][\p{L}\p{N}\-_+.]{0,360}$/u.test(p.linkText)
    )
      continue;
    for (const sku of list(p.items, 20)) {
      if (!identifier(sku?.itemId)) continue;
      const title =
        text(sku.nameComplete, 240) || text([p.productName, text(sku.name)].filter(Boolean).join(" · "), 240);
      const link = new URL("/" + encodeURIComponent(p.linkText) + "/p", "https://" + host);
      link.searchParams.set("skuId", sku.itemId);
      const image = imageFor(sku, cdn);
      for (const seller of list(sku.sellers, 8)) {
        const deal = seller?.commertialOffer;
        if (
          !identifier(seller?.sellerId) ||
          deal?.IsAvailable !== true ||
          !(deal.AvailableQuantity > 0) ||
          !validPrice(deal.Price)
        )
          continue;
        offers.push({
          id: host + ":" + sku.itemId + ":" + seller.sellerId,
          source,
          seller: text(seller.sellerName, 100) || source,
          title,
          image,
          department: text(p.categories?.[0]?.split?.("/")?.[1], 60),
          brand: field(p.brand),
          model: field(sku.Modelo) || field(p.Modelo),
          color: field(sku.Cor),
          size: field(sku.Tamanho),
          gtin: gtin(sku.ean),
          url: link.href,
          available: true,
          price: deal.Price,
          currency: "BRL",
          shipping: null,
          deliveredTotal: null,
          listPrice: validPrice(deal.ListPrice) && deal.ListPrice > deal.Price ? deal.ListPrice : null,
        });
        if (offers.length === 120) return offers;
      }
    }
  }
  return offers;
}

export const vtexProviders = stores.map(([name, host, cdn, categories]) => ({
  name,
  categories,
  async search({ query, signal }) {
    const url = new URL("/api/catalog_system/pub/products/search/", "https://" + host);
    // Some merchants reject the + form encoding for spaces.
    const ean = query.length === 14 && query.startsWith("0") ? query.slice(1) : query;
    const filter = gtin(query) ? "fq=alternateIds_Ean:" + ean : "ft=" + encodeURIComponent(query);
    url.search = "?" + filter + "&_from=0&_to=11";
    return parseProducts(await catalogData(url, signal), { name, host, cdn });
  },
}));
