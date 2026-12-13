import { selectedProduct } from "../js/retail";
import { showcases } from "../js/showcases";
import { createContext, useContext } from "react";
import { suggestion } from "../js/search-terms";
import { normalize } from "../js/stores";
import { gtin, barcode as identifier } from "../functions/_shared/identity";
import products from "./products.json";

export type Quote = {
  store: string;
  cityId?: string;
  menuDate?: string;
  price: number;
  url: string;
  note: string;
  condition?: string;
  sourceUrl?: string;
  ean?: string;
  gtin?: string;
  checkedAt?: string;
  observedAt?: string;
  available?: boolean;
  listPrice?: number | null;
  rating?: number | null;
  merchant?: string;
  sellerId?: string;
  shipping?: { cost: number; method: string; duration?: string } | null;
  photos?: string[];
  fields?: Record<string, string>;
  brand?: string;
  model?: string;
  mpn?: string;
};
export type Product = Omit<(typeof products)[number], "offers"> & { offers: Quote[]; brand?: string };
type Entry = [
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  [string, number, string, string, Partial<Quote>?][],
  string?,
  number?,
];
declare global {
  interface Window {
    ComparaeExtra?: Entry[];
  }
}
const extras: Product[] = (window.ComparaeExtra || []).map(
  ([id, cat, name, detail, search, photo, date, offers, brand, creditIndex = 0]) => ({
    brand,
    id,
    cat,
    name,
    detail,
    search,
    photo,
    date,
    credit: offers[creditIndex]?.[2] || "",
    offers: offers.map(([store, price, url, note, metadata]) => ({
      ...metadata,
      store,
      price,
      url,
      note,
      gtin: id.startsWith("gtin-") ? id.slice(5) : undefined,
    })),
  }),
);
delete window.ComparaeExtra;
export const catalog: Product[] = [...products.map(selectedProduct).filter(Boolean), ...extras].map((item) => ({
  ...item,
  offers: [...item.offers].sort((a, b) => a.price - b.price),
}));
export type Address = {
  cep: string;
  city: string;
  state: string;
  district: string;
  coords: { latitude: number; longitude: number } | null;
};
export const emptyAddress: Address = { cep: "", city: "", state: "", district: "", coords: null };
export const categories = Object.entries(showcases).map(([id, data]) => ({ id, ...data }));
export function productCode(p: Product) {
  const codes = (product(p.id) ?? p).offers.map((o) => o.ean || o.gtin || "").filter((c) => gtin(c));
  return codes.length && new Set(codes.map(gtin)).size === 1 ? codes[0] : "";
}
export const category = (id: string) => categories.find((c) => c.id === id);
const index = new Map(catalog.map((p) => [p.id, p]));
export const product = (id: string) => index.get(id);
export const amount = (p: Product) => p.offers[0]?.price;
export function priceSpread(offers: { price: number }[]) {
  if (offers.length < 2) return null;
  const cents = offers.map(({ price }) => Math.round(price * 100));
  return (Math.max(...cents) - Math.min(...cents)) / 100;
}
export const money = (value: number) => value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const when = (date: string) => date.split("-").reverse().join("/");
export const clean = (s: string) => (normalize(s) as string).replace(/[^a-z0-9]+/g, " ").trim();
const words = new Set(
  catalog
    .slice(0, 33)
    .flatMap((p) => clean([p.name, p.search, category(p.cat)?.name].join(" ")).split(" "))
    .filter((w) => /^[a-z]{4,}$/.test(w)),
);
export const correction = (query: string) => suggestion(query, words);
const searchCache = new Map<string, string>();
export function findProducts(q: string, items = catalog) {
  const barcode = identifier(q);
  if (barcode)
    return items.filter(
      (p) => p.id === "gtin-" + barcode || (!p.id.startsWith("gtin-") && gtin(productCode(p)) === barcode),
    );
  const phrase = clean(q);
  const terms = phrase.split(" ").filter((t) => t && !["da", "de", "do", "com", "para", "e"].includes(t));
  if (!terms.length) return [];
  const matches = items.filter((p) => {
    const section = category(p.cat);
    const words =
      searchCache.get(p.id) ??
      clean(
        [p.name, p.detail, p.search, section?.name, p.cat, section?.api === "fashion" ? "moda" : ""].join(
          " ",
        ),
      );
    searchCache.set(p.id, words);
    return terms.every(
      (t) => words.includes(t) || (t.length > 3 && t.endsWith("s") && words.includes(t.slice(0, -1))),
    );
  });
  const first: Product[] = [],
    rest: Product[] = [];
  for (const p of matches) (clean(p.name).includes(phrase) ? first : rest).push(p);
  return first.concat(rest);
}
export function searchHash(query: string) {
  return (
    "#buscar=" +
    encodeURIComponent(
      query
        .trim()
        .slice(0, 100)
        .replace(/[\uD800-\uDBFF]$/, ""),
    )
  );
}
export const outside = { target: "_blank", rel: "noopener noreferrer" };
export function safeUrl(value: unknown) {
  try {
    const url = new URL(String(value));
    return url.protocol === "https:" && !url.username && !url.password && !url.port ? url.href : "";
  } catch {
    return "";
  }
}
export function readList(key: string, limit: number): string[] {
  try {
    const ids = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(ids) ? [...new Set<string>(ids.filter((id) => product(id)))].slice(0, limit) : [];
  } catch {
    return [];
  }
}
export function readName() {
  try {
    const name = JSON.parse(localStorage.getItem("comparae.profile.v1") || "{}")?.name;
    return typeof name === "string" ? name.trim().split(/\s/)[0].slice(0, 18) : "";
  } catch {
    return "";
  }
}
type Shop = {
  catalog: Product[];
  favorites: string[];
  selected: string[];
  address: Address;
  changeAddress: () => void;
  favorite: (id: string) => void;
  compare: (id: string) => void;
  clear: () => void;
  notify: (text: string) => void;
};
export const ShopContext = createContext<Shop | null>(null);
export const useShop = () => useContext(ShopContext)!;
