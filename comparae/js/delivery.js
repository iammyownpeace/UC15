// Explicit municipality codes. Delivery platforms sometimes use a metropolitan area in the URL.
export const cities = {
  2611606: ["Recife", "PE"],
  2927408: ["Salvador", "BA"],
  3106200: ["Belo Horizonte", "MG"],
  3151800: ["Poços de Caldas", "MG"],
  3304557: ["Rio de Janeiro", "RJ"],
  3305109: ["São João de Meriti", "RJ"],
  3507506: ["Botucatu", "SP"],
  3509502: ["Campinas", "SP"],
  3516408: ["Francisco Morato", "SP"],
  3518800: ["Guarulhos", "SP"],
  3550308: ["São Paulo", "SP"],
  4106902: ["Curitiba", "PR"],
  5208707: ["Goiânia", "GO"],
};
const fold = (value) =>
  String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
export const municipality = (address) =>
  Object.keys(cities).find((id) => {
    const [city, state] = cities[id];
    return fold(city) === fold(address.city) && fold(state) === fold(address.state);
  });
export function localMenu(p, code) {
  if (p.cat !== "delivery") return p;
  const offers =
    code && Object.hasOwn(cities, code)
      ? p.offers.filter(
          (o) =>
            o.cityId === code &&
            /^https:\/\/99app\.com\/99food\/[a-z-]+\/(mcdonalds|burger-king|subway)-[\w-]+\/\d+\/$/.test(
              o.url,
            ),
        )
      : [];
  const menuCredit = p.credit.includes("99app.com/") ? offers[0]?.url || "" : p.credit;
  return { ...p, credit: menuCredit, offers };
}

// Municipal borders from IBGE. GPS is evaluated locally, including holes and islands.
function inside(x, y, ring) {
  let result = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = ring[i],
      [c, d] = ring[j];
    if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) result = !result;
  }
  return result;
}
export function cityAt({ longitude: x, latitude: y }, borders) {
  const hits = Object.keys(cities).filter((id) =>
    borders[id]?.some(
      ([outer, ...holes]) => inside(x, y, outer) && !holes.some((hole) => inside(x, y, hole)),
    ),
  );
  return hits.length === 1 ? cities[hits[0]] : null;
}
