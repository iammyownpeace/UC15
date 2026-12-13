import { gtin, text, validPrice } from "./identity.js";

const health = ["pharmacy", "beauty", "baby"];
const specialistStores = [
  ["Artwalk", "www.artwalk.com.br", "artwalk", ["fashion", "sports"]],
  ["ASICS", "www.asics.com.br", "asicsbr", ["sports", "fashion"]],
  ["Olympikus", "www.olympikus.com.br", "vulcabras", ["sports", "fashion"]],
  ["Mizuno", "www.mizuno.com.br", "mizunobr", ["sports", "fashion"]],
  ["Fila", "www.fila.com.br", "fila", ["sports", "fashion"]],
  ["New Balance", "www.newbalance.com.br", "newbrasil", ["sports", "fashion"]],
  ["Under Armour", "www.underarmour.com.br", "underarmourbr", ["sports", "fashion"]],
  ["Levi’s", "www.levi.com.br", "lojalevis", ["fashion"]],
  ["Reserva", "www.usereserva.com", "lojausereserva", ["fashion"]],
  ["Martins Fontes Paulista", "www.martinsfontespaulista.com.br", "martinsfontespaulista", ["books"]],
  ["Companhia das Letras", "www.companhiadasletras.com.br", "ciadasletras", ["books"]],
  ["Brastemp", "www.brastemp.com.br", "brastemp", ["home"]],
  ["Consul", "www.consul.com.br", "consul", ["home"]],
  ["Electrolux", "loja.electrolux.com.br", "electrolux", ["home"]],
  ["Oster", "www.oster.com.br", "jcsbrasil", ["home"]],
  ["Arno", "www.arno.com.br", "lojaarno", ["home"]],
  ["CASA&VIDEO", "www.casaevideo.com.br", "casaevideodigital", ["home", "technology"]],
  [
    "Americanas",
    "www.americanas.com.br",
    "americanas",
    ["technology", "toys", "books", "home", "sports", "fashion", "general", "pets", "baby", "beauty"],
  ],
];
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
  ["Alô Bebê", "www.alobebe.com.br", "alobebe", ["baby"]],
  ["PBKids", "www.pbkids.com.br", "rihappy", ["toys", "baby"]],
  ["Época Cosméticos", "www.epocacosmeticos.com.br", "epocacosmeticos", ["beauty"]],
  ["Hering", "www.hering.com.br", "hering", ["fashion"]],
  ["Motorola", "www.motorola.com.br", "brmotorolanew", ["technology"]],
  ["Chilli Beans", "loja.chillibeans.com.br", "chillibeans", ["fashion"]],
  ["Authentic Feet", "www.authenticfeet.com.br", "authenticfeet", ["fashion", "sports"]],
  ...specialistStores,
];
const list = (a, max) => (Array.isArray(a) ? a.slice(0, max) : []);
const field = (value) => text(Array.isArray(value) ? value[0] : value, 64);
const identifier = (v) => typeof v === "string" && /^[a-z0-9_.-]{1,90}$/i.test(v);

export async function catalogData(url, signal) {
  url = new URL(url);
  const response = await fetch(url, {
    credentials: "omit",
    // Workers also support manual mode on older compatibility dates. Reject 3xx below.
    redirect: "manual",
    signal,
    headers: { accept: "application/json" },
  });
  if (
    !response.ok ||
    !response.body ||
    !/^application\/json\b/i.test(response.headers.get("Content-Type") || "")
  ) {
    await response.body?.cancel();
    if (typeof WebSocketPair !== "undefined") console.warn("Catálogo", url.hostname, response.status);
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

export function imageFor(item, cdn) {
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

export function ratingFor(product) {
  const n = Number(field(product["Média de avaliação"]).replace(",", "."));
  return n > 0 && n <= 5 ? Math.round(n * 10) / 10 : null;
}
export function bookCode(p) {
  const raw = field(p?.ISBN).replace(/[- ]/g, "");
  return /^97[89]\d{10}$/.test(raw) ? gtin(raw) : "";
}
export function parseProducts(data, { name: source, host, cdn }, maxProducts = 12) {
  const offers = [];
  for (const p of list(data, maxProducts)) {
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
          sellerId: String(seller.sellerId),
          sharedSku: cdn === "rihappy" ? cdn + ":" + sku.itemId : undefined,
          mpn: field(sku.manufacturerCode) || field(p.manufacturerCode),
          rating: ratingFor(p),
          seller: text(seller.sellerName, 100) || source,
          title,
          image,
          department: text(p.categories?.[0]?.split?.("/")?.[1], 60),
          brand: field(p.brand),
          model: field(sku.Modelo) || field(p.Modelo),
          color: field(sku.Cor),
          size: field(sku.Tamanho),
          gtin: gtin(sku.ean) || bookCode(p),
          url: link.href,
          available: true,
          price: deal.Price,
          currency: "BRL",
          shipping: null,
          deliveredTotal: null,
          listPrice: validPrice(deal.ListPrice) && deal.ListPrice > deal.Price ? deal.ListPrice : null,
        });
        if (offers.length === (maxProducts > 12 ? 1200 : 120)) return offers;
      }
    }
  }
  return offers;
}

export const catalogs = stores.map(([name, host, cdn, categories]) => ({
  name,
  host,
  cdn,
  categories,
  searchPath:
    "/api/catalog_system/pub/products/search" +
    (["Época Cosméticos", "Alô Bebê", "PBKids"].includes(name) || specialistStores.some((v) => v[0] === name)
      ? ""
      : "/"),
}));
export const vtexProviders = catalogs.map(({ name, host, cdn, categories, searchPath }) => ({
  name,
  categories,
  async search({ query, signal }) {
    const url = new URL(searchPath, "https://" + host);
    // Some merchants reject the + form encoding for spaces.
    const ean =
      query.length === 14 && query.startsWith("0") && !["Artwalk", "Authentic Feet"].includes(name)
        ? query.slice(1)
        : query;
    const filter = gtin(query) ? "fq=alternateIds_Ean:" + ean : "ft=" + encodeURIComponent(query);
    url.search = "?" + filter + "&_from=0&_to=11";
    return parseProducts(await catalogData(url, signal), { name, host, cdn });
  },
}));
