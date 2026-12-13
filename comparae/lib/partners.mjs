import { readFile, writeFile } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";
import { catalogs, catalogData, parseProducts } from "../functions/_shared/vtex.js";
import { compareOffers, gtin } from "../functions/_shared/identity.js";
import { normalize } from "../js/stores.js";
import { checkCatalog } from "../functions/_shared/catalog-links.js";
const load = async (name) => JSON.parse(await readFile("components/" + name + ".json", "utf8"));
const base = await load("products"),
  extra = await load("catalog-extra");
const index = new Map(extra.map((p) => [p.id, p]));
const reserved = new Set(base.flatMap((p) => p.offers.flatMap((o) => [o.url, gtin(o.ean || o.gtin)])));
const stores = {
  "Alô Bebê": [
    "bebe",
    "fralda|mamadeira|chupeta|mordedor|carrinho de bebe|cadeira de alimentacao|banheira|lenco umedecido",
  ],
  PBKids: ["brinquedos", "lego|boneca|quebra cabeca|brinquedo educativo|massinha|pelucia|jogo de tabuleiro"],
  "Época Cosméticos": [
    "beleza",
    "shampoo|cerave|condicionador|mascara capilar|nivea|perfume|protetor solar|batom|hidratante",
  ],
  Hering: ["roupas", "camiseta|camisa|calca|jaqueta|vestido|moletom|shorts|polo"],
  Motorola: ["celulares", "smartphone|motorola edge|moto g|razr"],
  "Authentic Feet": ["calcados", "tenis|nike|adidas|asics|puma|sandalia|chinelo|new balance"],
  "Chilli Beans": ["acessorios", "oculos|relogio|pulseira"],
  Bemol: [
    "",
    "fone|televisao|smartphone|notebook|cafeteira|geladeira|liquidificador|ps5|controle|monitor|mouse|tablet|smartwatch|perfume|tenis|brinquedo|livro|fralda|racao",
  ],
  Webcontinental: [
    "",
    "fone|smart tv|notebook|mouse|teclado|cadeira|panela|geladeira|tenis|brinquedo|livro|fralda|pampers|racao|mochila|monitor|console",
  ],
  "Drogaria São Paulo": ["", "cerave|pampers|nivea|protetor solar|shampoo|fralda"],
  "Pague Menos": ["", "nivea|cerave|fralda|pampers|protetor solar|shampoo"],
  Cobasi: ["", "racao|pedigree|granplus|brinquedo|gatos"],
  "C&A": ["", "camiseta|tenis|relogio|blusa|bolsa"],
  "Livrarias Curitiba": ["", "livro|romance|infantil|manga"],
  "Ri Happy": ["", "lego|boneca|pelucia|brinquedo|quebra cabeca|console"],
};
const seen = new Set(),
  seenPaths = new Set();
const additions = [];
async function collect(store) {
  const [category, terms] = stores[store.name];
  let count = 0,
    failures = 0;
  for (const q of terms.split("|")) {
    const endpoint =
      "https://" + store.host + store.searchPath + "?ft=" + encodeURIComponent(q) + "&_from=0&_to=23";
    try {
      const data = await catalogData(endpoint, AbortSignal.timeout(8000));
      const now = new Date().toISOString();
      for (const o of parseProducts(data, store, 24)) {
        if (!o.gtin || !o.image || reserved.has(o.gtin) || reserved.has(o.url) || seen.has(o.url)) continue;
        const id = "gtin-" + o.gtin;
        const name = o.title.replace(/\s+/g, " ").trim();
        const n = normalize(name);
        if (
          /[<>]/.test(name) ||
          /\b(tiro|pistola|arma|militar|espada|batalha|guerra|lancador|nerf|espingarda|metralhadora|revolver|combate|sexy|lingerie|suplemento|antipulgas|remedio|capsulas?|medicamento|teste nao comprar|usado|seminovo|recondicionado|adulto geriatrico)\b/.test(
            n,
          )
        )
          continue;
        const path = new URL(o.url).pathname;
        let p = index.get(id);
        const entry = {
          store: o.source,
          price: o.price,
          url: o.url,
          note: "Vendido por " + o.seller,
          gtin: o.gtin,
          sellerId: o.sellerId,
          merchant: o.seller,
          observedAt: now,
          listPrice: o.listPrice || undefined,
          rating: o.rating || undefined,
        };
        if (!p) {
          if (!category || seenPaths.has(path) || name.length < 6) continue;
          if (category === "celulares" && !/^(smartphone|motorola|moto )/.test(n)) continue;
          if (category === "calcados" && !/\b(tenis|bota|chinelo|sandalia|sapato|chuteira)\b/.test(n))
            continue;
          if (category === "acessorios" && !/\b(oculos|relogio|pulseira)\b/.test(n)) continue;
          const detail =
            [o.brand, o.color, o.size].filter(Boolean).join(" · ") || o.department || "GTIN " + o.gtin;
          p = {
            id,
            name,
            cat: category,
            detail,
            brand: o.brand,
            search: o.model || "",
            photo: o.image.replace("-180-180/", "-480-480/"),
            date: new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" }).format(new Date(now)),
            credit: o.url,
            offers: [],
          };
          index.set(id, p);
          seenPaths.add(path);
          additions.push(p);
        }
        const prior = p.offers.find((a) => a.store === o.source);
        if (prior && prior.url !== entry.url) continue;
        if (prior && prior.sellerId && prior.sellerId !== o.sellerId) continue;
        if (prior && !prior.sellerId && prior.note.startsWith("Vendido por ") && prior.note !== entry.note)
          continue;
        if (!prior && p.offers.length) {
          const original = {
            ...o,
            id: "existing",
            title: p.name,
            brand: p.brand || p.detail.split(" · ")[0],
            model: p.search,
            color: "",
            size: "",
            mpn: "",
          };
          if (new Set(compareOffers([original, o], "").map((x) => x.groupId)).size !== 1) continue;
          if (
            p.offers.some(
              (a) =>
                a.url.endsWith("?skuId=" + new URL(o.url).searchParams.get("skuId")) &&
                ["PBKids", "Ri Happy"].includes(a.store) &&
                store.cdn === "rihappy",
            )
          )
            continue;
        }
        if (prior) Object.assign(prior, entry);
        else p.offers.push(entry);
        if (o.brand && p.credit === o.url) p.brand = o.brand;
        p.offers.sort((a, b) => a.price - b.price);
        seen.add(o.url);
        count++;
      }
      failures = 0;
    } catch (e) {
      if (e.cooldown || ++failures >= 2) break;
    }
    await delay(1300);
  }
  console.log(store.name, count);
}
const queue = catalogs.filter((s) => stores[s.name]);
await Promise.all(
  Array.from({ length: 4 }, async () => {
    while (queue.length) await collect(queue.shift());
  }),
);
const final = [...extra, ...additions];
checkCatalog([...base, ...final]);
await writeFile("components/catalog-extra.json", JSON.stringify(final));
console.log({ added: additions.length, observed: seen.size });
