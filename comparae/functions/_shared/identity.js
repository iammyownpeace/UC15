// Keep GTINs as strings. The check digit covers the full 14-position representation.
export function gtin(value) {
  const digits = String(value ?? "").trim();
  if (!/^(?:\d{8}|\d{12,14})$/.test(digits) || /^(\d)\1+$/.test(digits)) return "";
  const code = digits.padStart(14, "0");
  return [...code].reduce((sum, d, i) => sum + Number(d) * (i % 2 ? 1 : 3), 0) % 10 ? "" : code;
}

export function text(value, limit = 160) {
  return typeof value === "string"
    ? value
        .replace(/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g, " ")
        .trim()
        .slice(0, limit)
    : "";
}
export const validPrice = (value) =>
  Number.isFinite(value) && value > 0 && value <= 10_000_000 && Math.round(value * 100) / 100 === value;
const clean = (value) =>
  text(value, 600)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/(\d)[.,](\d)/g, "$1_$2")
    .replace(/[^a-z0-9_]+/g, " ")
    .trim()
    .replace(/(\d)\s+(gb|tb|kg|g|ml|mg|v|hz|mm|cm|l)\b/g, "$1$2");
const compact = (s) => clean(s).replaceAll(" ", "");
const phone = (s) =>
  s.match(/\biphone\s*(\d{1,2}[a-z]?)(?:\s*(pro max|pro|plus|mini|air))?\b/)?.[0].replaceAll(" ", "");
const condition = (s) =>
  /\b(revisad[oa]|recondicionad[oa]|usad[oa]|seminov[oa]|vitrine|refurbished)\b/.test(s);
const unique = (values) => [...new Set(values)].sort().join(",");

// Some catalogs fill the brand field with the manufacturer. Only normalize a known pairing when the title also confirms the brand.
function brandName(item) {
  const brand = compact(item.brand);
  const title = clean(item.title);
  if (["proctergamblebrasil", "proctergamble", "pampers"].includes(brand) && /\bpampers\b/.test(title))
    return "Pampers";
  if (brand === "cerave") return "CeraVe";
  return item.brand;
}

function signature(item) {
  const title = clean(item.title);
  const specs = {
    brand: compact(item.brand),
    model: compact(item.model),
    phone: phone(title),
    condition: condition(title) ? "second-hand" : item.condition || "unknown",
    capacity: unique(title.match(/\b\d+(?:_\d+)?(?:ml|l|kg|mg|g)\b/g) || []),
    voltage: unique(title.match(/\b(?:110v|127v|220v|bivolt)\b/g) || []),
    units: title.match(/\b(\d+)\s*(?:unidades|un|unid|unids|pecas)\b/)?.[1],
    kit: /\b(?:kit|combo|pack)\b/.test(title) ? "yes" : "no",
    color:
      compact(item.color) ||
      title.match(/\b(preto|branco|azul|vermelho|verde|cinza|rosa|amarelo|prata|dourado)\b/)?.[1],
    size:
      compact(item.size) ||
      (/\bfraldas?\b/.test(title) ? title.match(/\b(rn|p|m|g|xg|xxg|xxxg)\b/)?.[1] : undefined),
  };
  const memory = [...title.matchAll(/\b(\d+)(gb|tb)\b/g)].map(
    ([, n, u]) => Number(n) * (u === "tb" ? 1024 : 1),
  );
  if (memory.length) specs.memory = Math.max(...memory);
  return Object.fromEntries(Object.entries(specs).filter(([, value]) => value));
}

function relevance(item, query) {
  const title = clean(item.title + " " + (item.brand || "") + " " + (item.model || ""));
  const tokens = title.split(" ");
  const terms = clean(query)
    .split(" ")
    .filter((t) => t && !["para", "de", "da", "do", "com"].includes(t));
  const wanted = phone(clean(query));
  const accessory = /\b(capa|capinha|pelicula|carregador|cabo|case|suporte)\b/;
  const conflict =
    (wanted && phone(title) !== wanted) || (accessory.test(title) && !accessory.test(clean(query)));
  const hits = terms.filter((t) => tokens.includes(t)).length;
  return { related: !!conflict || hits !== terms.length, score: hits - (conflict ? terms.length : 0) };
}

// Conflicting facts split even a valid shared barcode. A missing field never bridges two conflicting groups.
export function compareOffers(offers, query, limit = 120) {
  const distinct = new Map(),
    groups = new Map(),
    barcode = gtin(query);
  for (const item of offers) {
    if (
      !item ||
      !validPrice(item.price) ||
      !item.title ||
      !item.id ||
      item.currency !== "BRL" ||
      distinct.has(item.id)
    )
      continue;
    distinct.set(item.id, true);
    const code = gtin(item.gtin);
    if (barcode && code !== barcode) continue;
    const key = code || "listing:" + item.id;
    const normalized = { ...item, brand: brandName(item) };
    const specs = signature(normalized);
    const candidates = groups.get(key) || [];
    let group = candidates.find((g) =>
      Object.entries(specs).every(([k, v]) => !g.specs[k] || g.specs[k] === v),
    );
    if (!group) {
      group = { key: key + ":" + candidates.length, specs: {}, items: [], score: -Infinity, related: true };
      candidates.push(group);
      groups.set(key, candidates);
    }
    Object.assign(group.specs, specs);
    const rank = barcode ? { score: 1, related: false } : relevance(item, query);
    group.score = Math.max(group.score, rank.score);
    group.related = group.related && rank.related;
    group.items.push({ ...normalized, gtin: code, groupId: group.key });
  }
  const all = [...groups.values()].flat();
  for (const g of all) g.items.sort((a, b) => a.price - b.price);
  all.sort(
    (a, b) =>
      Number(a.related) - Number(b.related) ||
      b.score - a.score ||
      Number(b.items.length > 1) - Number(a.items.length > 1) ||
      a.items[0].price - b.items[0].price,
  );
  return all.flatMap((g) => g.items.map((i) => ({ ...i, related: g.related }))).slice(0, limit);
}
