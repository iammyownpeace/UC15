import { showcases } from "../js/showcases";
import { createContext, useContext } from "react";
import { suggestion } from "../js/search-terms";
import { normalize } from "../js/stores";
import { gtin } from "../functions/_shared/identity";
import products from "./products.json";

export type Quote = {
  store: string;
  price: number;
  url: string;
  note: string;
  condition?: string;
  sourceUrl?: string;
  ean?: string;
  gtin?: string;
  checkedAt?: string;
};
export type Product = Omit<(typeof products)[number], "offers"> & { offers: Quote[] };
export const catalog: Product[] = products.map((item) => ({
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
export const product = (id: string) => catalog.find((p) => p.id === id);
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
    .flatMap((p) => clean([p.name, p.search, category(p.cat)?.name].join(" ")).split(" "))
    .filter((w) => /^[a-z]{4,}$/.test(w)),
);
export const correction = (query: string) => suggestion(query, words);
export function findProducts(q: string, items = catalog) {
  const barcode = gtin(q);
  if (barcode) return items.filter((p) => gtin(productCode(p)) === barcode);
  const terms = clean(q)
    .split(" ")
    .filter((t) => t && !["da", "de", "do", "com", "para", "e"].includes(t));
  if (!terms.length) return [];
  return items
    .filter((p) => {
      const section = category(p.cat);
      const words = clean(
        [p.name, p.detail, p.search, section?.name, p.cat, section?.api === "fashion" ? "moda" : ""].join(
          " ",
        ),
      );
      return terms.every(
        (t) => words.includes(t) || (t.length > 3 && t.endsWith("s") && words.includes(t.slice(0, -1))),
      );
    })
    .sort((a, b) => Number(clean(b.name).includes(clean(q))) - Number(clean(a.name).includes(clean(q))));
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
