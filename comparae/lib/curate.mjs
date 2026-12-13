import { readdir, readFile, writeFile } from "node:fs/promises";
import { catalogs } from "../functions/_shared/vtex.js";
import { gtin, compareOffers, validPrice } from "../functions/_shared/identity.js";
import { checkCatalog } from "../functions/_shared/catalog-links.js";
import { selectedStore, selectedProduct, profile } from "../js/selection.js";
import base from "../components/products.json" with { type: "json" };
import original from "../components/catalog-extra.json" with { type: "json" };
const file = ".catalog-cache",
  write = process.argv.includes("--write");
const directory = new Map(catalogs.map((c) => [c.name, c]));
const links = new Map([...base, ...original].flatMap((p) => p.offers.map((o) => [o.url, p.id])));
const reserved = new Set(base.flatMap((p) => p.offers.map((o) => gtin(o.ean || o.gtin))));
const references = new Map(original.map((p) => [p.id, p]));
const incoming = new Map();
const compact = (s) =>
  String(s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
let scanned = 0;
for (const f of (await readdir(file)).sort()) {
  if (!f.endsWith(".json")) continue;
  const rows = JSON.parse(await readFile(file + "/" + f, "utf8"));
  for (const o of rows) {
    scanned++;
    const store = directory.get(o.source),
      id = "gtin-" + o.gtin;
    if (
      !store ||
      !selectedStore(o.cat, o.source) ||
      gtin(o.gtin) !== o.gtin ||
      reserved.has(o.gtin) ||
      !validPrice(o.price) ||
      !o.available ||
      !o.image ||
      !o.observedAt
    )
      continue;
    if (
      !o.url.startsWith("https://" + store.host + "/") ||
      !o.image.startsWith("https://" + store.cdn + ".vteximg.com.br/") ||
      (links.has(o.url) && links.get(o.url) !== id)
    )
      continue;
    const bucket = incoming.get(id) || new Map();
    const same = bucket.get(o.source);
    if (!same || o.price < same.price || (o.url === same.url && o.observedAt > same.observedAt))
      bucket.set(o.source, o);
    incoming.set(id, bucket);
  }
}
let merged = 0,
  added = 0,
  rejected = 0,
  updated = 0;
function compatible(p, o, prior) {
  if (p.cat !== o.cat) return false;
  if (p.cat === "livros") return /^097[89]/.test(o.gtin);
  const a = profile(p),
    b = profile({ id: "candidate:" + o.id, name: o.title, cat: o.cat, detail: o.brand });
  if (
    (a.kind && b.kind && a.kind !== b.kind) ||
    (a.audience && b.audience && a.audience !== b.audience) ||
    (a.size && b.size && a.size !== b.size)
  )
    return false;
  if (
    p.offers.some(
      (x) =>
        ["Ri Happy", "PBKids"].includes(x.store) &&
        ["Ri Happy", "PBKids"].includes(o.source) &&
        new URL(o.url).searchParams.get("skuId") === new URL(x.url).searchParams.get("skuId"),
    )
  )
    return false;
  const saved = {
    title: p.name,
    source: "saved",
    id: "existing",
    brand: p.brand || p.detail.split(" · ")[0],
    model: p.search,
    gtin: o.gtin,
    currency: "BRL",
    price: p.offers[0].price,
  };
  const list = prior.length ? prior : [saved];
  return list.every((x) => new Set(compareOffers([x, o], "").map((v) => v.groupId)).size === 1);
}
function meta(o) {
  return {
    store: o.source,
    price: o.price,
    url: o.url,
    note: "Vendido por " + o.seller,
    gtin: o.gtin,
    sellerId: o.sellerId,
    merchant: o.seller,
    observedAt: o.observedAt,
    listPrice: o.listPrice || undefined,
    rating: o.rating || undefined,
  };
}
const designs = new Set(original.map((p) => p.credit?.split("?")[0]));
const counts = new Map(),
  newItems = [];
for (const [id, bucket] of [...incoming].sort((a, b) => b[1].size - a[1].size)) {
  const offers = [...bucket.values()].sort((a, b) => a.price - b.price),
    known = references.get(id);
  let p = known;
  const prior = [];
  for (const o of offers) {
    if (!p) {
      const detail = [o.brand, o.color, o.size && "Tam. " + o.size].filter(Boolean).join(" · ");
      p = {
        id,
        name: o.title.replace(/\s+/g, " ").trim(),
        cat: o.cat,
        brand: o.brand,
        detail: detail || o.department || "GTIN " + o.gtin,
        search: o.model || "",
        photo: o.image.replace("-180-180/", "-480-480/"),
        date: new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" }).format(
          new Date(o.observedAt),
        ),
        credit: o.url,
        offers: [],
      };
    }
    const prev = p.offers.find((x) => x.store === o.source);
    if (prev) {
      if (
        prev.url === o.url &&
        (!prev.sellerId || prev.sellerId === o.sellerId) &&
        (!prev.observedAt || prev.observedAt < o.observedAt)
      ) {
        Object.assign(prev, meta(o));
        prior.push(o);
        updated++;
      }
      continue;
    }
    if (p.offers.length && !compatible(p, o, prior)) {
      rejected++;
      continue;
    }
    if (known) merged++;
    p.offers.push(meta(o));
    prior.push(o);
  }
  if (!p || !p.offers.length) continue;
  p.offers.sort((a, b) => a.price - b.price);
  if (known) continue;
  const key = p.cat + " " + p.offers[0].store;
  const model = p.credit.split("?")[0];
  // Keep every multi-store variant. Single-store alternatives get one size per design.
  if (p.offers.length === 1) {
    if (
      ![
        "calcados",
        "roupas",
        "livros",
        "acessorios",
        "casa",
        "eletronicos",
        "informatica",
        "celulares",
        "games",
      ].includes(p.cat)
    )
      continue;
    if (designs.has(model) || ["Bemol", "Webcontinental", "Livrarias Curitiba"].includes(p.offers[0].store))
      continue;
    if ((counts.get(key) || 0) >= (["calcados", "roupas"].includes(p.cat) ? 75 : 32)) continue;
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  designs.add(model);
  added++;
  newItems.push(p);
}
const result = original.concat(newItems);
checkCatalog(base.concat(result));
const all = base.concat(result);
console.log({
  scanned,
  distinct: incoming.size,
  added,
  merged,
  updated,
  rejected,
  products: all.length,
  offers: all.reduce((n, p) => n + p.offers.length, 0),
});
for (const [category, items] of Object.entries(
  Object.groupBy(all.map(selectedProduct).filter(Boolean), (p) => p.cat),
)) {
  const comparable = items.filter((p) => p.offers.length >= 2);
  console.log(
    category,
    items.length,
    comparable.length,
    comparable.filter((p) => p.offers.length >= 3).length,
    new Set(comparable.map((p) => profile(p).shape)).size,
  );
}
for (const k of ["tenis", "camiseta"]) {
  const rows = all.map(selectedProduct).filter((p) => p && profile(p).kind === k);
  console.log(
    k,
    rows.length,
    new Set(rows.map((p) => profile(p).shape)).size,
    rows.filter((p) => p.offers.length >= 2).length,
    new Set(rows.flatMap((p) => p.offers.map((o) => o.store))).size,
  );
}
if (write) await writeFile("components/catalog-extra.json", JSON.stringify(result));
