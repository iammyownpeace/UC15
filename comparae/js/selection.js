import { selectedProduct } from "./retail.js";
export { selectedProduct, selectedStore, curated } from "./retail.js";
const simplify = (value) =>
  String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
const patterns = {
  calcados: /\b(tenis|sandalia|chinelo|sapato|bota|chuteira|sapatilha|papete|tamanco|mocassim|rasteira)\b/,
  roupas:
    /\b(camiseta|t shirt|camisa polo|camisa|regata|bermuda|shorts?|calca|saia|vestido|blusa|jaqueta|moletom|sueter|casaco|legging)\b/,
  acessorios:
    /\b(relogio|smartwatch|oculos|mochila|bolsa|bone|carteira|cinto|carregador|pulseira|power bank|capa|pelicula)\b/,
  casa: /\b(micro ondas|microondas|geladeira|refrigerador|fogao|forno|cafeteira|sanduicheira|batedeira|liquidificador|cooktop|freezer|lavadora|ar condicionado|cadeira|panela|mesa|air fryer|fritadeira|ventilador|aspirador|colchao|armario|luminaria|travesseiro|jogo de cama)\b/,
  games: /\b(controle|joystick|console|playstation|xbox|nintendo|jogo|cadeira gamer)\b/,
  eletronicos:
    /\b(tv|televisor|tablet|fone|headphone|caixa de som|soundbar|microfone|camera|projetor|headset)\b/,
  celulares: /\b(smartphone|iphone|celular|galaxy|redmi|motorola)\b/,
  informatica:
    /\b(notebook|monitor|ssd|teclado|impressora|roteador|mouse|headset|webcam|processador|placa de video|memoria|gabinete|placa mae|pendrive)\b/,
  beleza:
    /\b(shampoo|perfume|colonia|esmalte|protetor solar|condicionador|locao|serum|hidratante|sabonete|batom|mascara capilar|desodorante|maquiagem|creme)\b/,
  brinquedos:
    /\b(lego|barbie|jogo de tabuleiro|boneca|quebra cabeca|pelucia|massinha|hot wheels|boneco|carrinho|brinquedo educativo)\b/,
  bebe: /\b(fralda|fraldas|lenco umedecido|chupeta|mamadeira|carrinho|berco|mordedor|banheira|shampoo|sabonete)\b/,
  pets: /\b(racao|areia|sache|coleira|brinquedo|petisco|shampoo|comedouro|bebedouro)\b/,
};
const types = {
  "t shirt": "camiseta",
  refrigerador: "geladeira",
  "air fryer": "fritadeira",
  "micro ondas": "microondas",
  headphone: "fone",
  televisor: "tv",
  short: "shorts",
  fraldas: "fralda",
  joystick: "controle",
};
const attrs = new Map();
export function profile(p) {
  const cached = attrs.get(p.id);
  if (cached) return cached;
  const name = simplify(p.name);
  const type = patterns[p.cat]?.exec(name)?.[1];
  const audience = /\b(infantil|kids|juvenil|menino|menina|baby)\b/.test(name)
    ? "infantil"
    : name.match(/\b(masculin|feminin)/)?.[1] || "";
  const kind =
    p.cat === "celulares" && type ? "smartphone" : p.cat === "livros" ? "livro" : types[type] || type || "";
  const size =
    p.cat === "calcados"
      ? name.match(/\b(?:tam )?([2-5]\d)\s*$/)?.[1]
      : p.cat === "roupas"
        ? name.match(/\b(pp|p|m|g|gg|xg|xgg|ggg|xl|xs|xxl)\s*$/)?.[1]
        : "";
  const detailSize = /^(?:roupas|calcados)$/.test(p.cat)
    ? simplify(p.detail).match(/\b(?:tam|tamanho) (pp|p|m|g|gg|xg|xgg|ggg|xl|xs|xxl|[2-5]\d)\b/)?.[1]
    : "";
  const shape =
    p.cat === "calcados" || p.cat === "roupas"
      ? name.replace(/\s(?:tam )?(?:[2-5]\d|pp|p|m|g|gg|xg|xgg|ggg|xl|xs|xxl)$/, "")
      : name;
  const group = p.cat + ":" + kind;
  const data = {
    name,
    kind,
    group,
    shape,
    size: size || detailSize,
    audience,
    terms: [
      ...new Set(
        shape.split(" ").filter((v) => v.length > 2 && !["para", "com", "uma", "the", "livro"].includes(v)),
      ),
    ],
    brand: simplify(p.brand || p.detail?.split(" · ")[0]),
    animal: p.cat === "pets" ? name.match(/\b(gato|gatos|caes|cao|cachorro)/)?.[1]?.slice(0, 1) : "",
    activity: name.match(/\b(corrida|casual|treino|trilha|futsal|basquete|skate|futebol)\b/)?.[1] || "",
  };
  attrs.set(p.id, data);
  return data;
}
const lookups = new WeakMap();
function byKind(items) {
  if (lookups.has(items)) return lookups.get(items);
  const map = new Map();
  for (const original of items) {
    const p = selectedProduct(original);
    if (!p) continue;
    const info = profile(p);
    if (!info.kind) continue;
    if (!map.has(info.group)) map.set(info.group, []);
    map.get(info.group).push(p);
  }
  lookups.set(items, map);
  return map;
}
export function alternatives(product, catalog, limit = 6, checkOnly = false) {
  const a = profile(product);
  if (!a.kind || product.cat === "delivery") return [];
  const seen = new Set(product.offers.map((o) => o.store));
  const matches = [];
  for (const other of byKind(catalog).get(a.group) || []) {
    if (other.id === product.id) continue;
    const b = profile(other);
    if (
      a.shape === b.shape ||
      (a.audience && b.audience && a.audience !== b.audience) ||
      (a.animal && b.animal && a.animal !== b.animal) ||
      (a.activity && b.activity && a.activity !== b.activity)
    )
      continue;
    if ((a.audience === "infantil") !== (b.audience === "infantil")) continue;
    const offer = other.offers.find((o) => !seen.has(o.store));
    if (!offer) continue;
    const overlap = a.terms.filter((t) => b.terms.includes(t)).length;
    if (a.kind === "livro" && overlap < 2) continue;
    if ((a.kind === "tenis" || a.kind === "camiseta") && a.size && b.size && a.size !== b.size) continue;
    if (checkOnly) return [{ p: other, offer }];
    const ratio = offer.price / product.offers[0]?.price;
    const score =
      overlap * 4 +
      Number(a.brand === b.brand) * 3 +
      (a.size && a.size === b.size ? 7 : 0) +
      (a.activity && a.activity === b.activity ? 6 : 0) +
      (a.audience === b.audience ? 3 : 0) -
      Math.min(5, Math.abs(Math.log(ratio || 1)));
    matches.push({ p: other, offer, score, shape: b.shape });
  }
  matches.sort((x, y) => y.score - x.score);
  const used = new Set(),
    shops = new Set(),
    output = [];
  for (const distinct of [true, false]) {
    for (const row of matches) {
      if (output.length >= limit) return output;
      if (used.has(row.shape) || (distinct && shops.has(row.offer.store))) continue;
      used.add(row.shape);
      shops.add(row.offer.store);
      output.push(row);
    }
  }
  return output;
}
const possible = new WeakMap();
export function hasAlternative(p, catalog) {
  const cached = possible.get(catalog) || new Map();
  possible.set(catalog, cached);
  const key = p.id + "|" + p.offers.map((o) => o.store).join("|");
  if (!cached.has(key)) cached.set(key, alternatives(p, catalog, 1, true).length > 0);
  return cached.get(key);
}
export function diversify(items, byCategory = false) {
  const deferred = [],
    groups = new Map(),
    models = new Set();
  for (const p of items) {
    const { group, shape } = profile(p);
    if (models.has(shape)) {
      deferred.push(p);
      continue;
    }
    models.add(shape);
    const k = byCategory ? p.cat : group;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(p);
  }
  const queues = [...groups.values()];
  const first = [];
  for (let n = 0; queues.some((q) => q.length > n); n++)
    for (const list of queues) if (list[n]) first.push(list[n]);
  return first.concat(deferred);
}
