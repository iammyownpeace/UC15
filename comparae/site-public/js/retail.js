// See LOJAS.md for the evidence by sector. Only public offers at these storefronts are shown.
const sport = ["ASICS", "Olympikus", "Mizuno", "New Balance", "Fila", "Artwalk", "Authentic Feet"];
const pharmacy = ["Drogaria São Paulo", "Pague Menos", "Drogarias Pacheco"];
const technology = [
  "Mercado Livre",
  "Shopee",
  "Amazon",
  "Magalu",
  "KaBuM!",
  "Americanas",
  "Fast Shop",
  "Carrefour",
];
export const curated = {
  casa: [
    "Magalu",
    "Mercado Livre",
    "Amazon",
    "Americanas",
    "Electrolux",
    "Brastemp",
    "Consul",
    "Fast Shop",
    "Carrefour",
  ],
  eletronicos: ["LG", ...technology],
  acessorios: ["Chilli Beans", "C&A", "Hering", ...sport, "Motorola", "Amazon", "Americanas"],
  roupas: ["C&A", "Hering", ...sport, "Americanas", "Renner", "Riachuelo"],
  celulares: ["Motorola", "Samsung", "Apple", ...technology],
  games: ["Ri Happy", ...technology],
  calcados: ["adidas", "Nike", "Netshoes", "Centauro", ...sport, "C&A", "Americanas"],
  beleza: ["O Boticário", "Época Cosméticos", ...pharmacy, "Americanas"],
  informatica: ["Dell", "Lenovo", ...technology],
  pets: ["Cobasi", "Petz", "Petlove", "Magalu", "Americanas"],
  livros: ["Livrarias Curitiba", "Martins Fontes Paulista", "Amazon", "Americanas"],
  brinquedos: ["Ri Happy", "PBKids", "Alô Bebê", "Americanas", "Magalu"],
  bebe: ["Alô Bebê", "Ri Happy", "PBKids", ...pharmacy, "Americanas"],
};
const active = new Set(Object.values(curated).flat());
export const popularStore = (name) => active.has(name);
export const selectedStore = (cat, name) => Object.hasOwn(curated, cat) && curated[cat].includes(name);
// Excluded networks can also supply offers as third-party marketplace sellers.
export const eligibleSeller = (seller) =>
  !/\b(webcontinental|bemol|casa\s*(?:&|e)\s*video|drogaria venancio|companhia das letras)\b/i.test(seller || "");
export function selectedProduct(p) {
  if (p.cat === "delivery") return p;
  const offers = p.offers.filter((o) => selectedStore(p.cat, o.store) && eligibleSeller(o.merchant || o.note));
  if (!offers.length) return null;
  if (offers.length === p.offers.length) return p;
  return {
    ...p,
    offers,
    credit:
      p.credit && p.offers.some((o) => o.url === p.credit) && !offers.some((o) => o.url === p.credit)
        ? ""
        : p.credit,
  };
}
