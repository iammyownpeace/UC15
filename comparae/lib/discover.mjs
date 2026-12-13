import { catalogs, catalogData, parseProducts } from "../functions/_shared/vtex.js";
import { mkdir, writeFile, readFile } from "node:fs/promises";
import { setTimeout as wait } from "node:timers/promises";
import { normalize } from "../js/stores.js";
import extra from "../components/catalog-extra.json" with { type: "json" };
const dir = ".catalog-cache";
await mkdir(dir, { recursive: true });
const jobs = new Map();
function add(stores, category, keywords, count = 1) {
  for (const s of stores.split("|")) {
    const array = jobs.get(s) || [];
    for (const term of keywords.split("|"))
      for (let page = 0; page < (count >= 3 ? count * 3 : count); page++)
        array.push({ category, term, page });
    jobs.set(s, array);
  }
}
const sports = "ASICS|New Balance|Under Armour|Mizuno|Olympikus|Fila";
const multi = "Artwalk|Authentic Feet";
add(
  multi,
  "calcados",
  "tenis|tenis asics|tenis new balance|tenis fila|tenis nike|tenis adidas|tenis mizuno|tenis puma|tenis vans|tenis olympikus",
  2,
);
add(
  multi,
  "roupas",
  "camiseta|camiseta nike|camiseta adidas|camiseta new balance|camiseta masculina|camiseta feminina|moletom|shorts",
  2,
);
add(multi, "acessorios", "bone|mochila|bolsa");
add(sports, "calcados", "tenis", 5);
add(sports, "roupas", "camiseta", 3);
add(sports, "acessorios", "mochila|bone");
add(
  "Levi’s|Hering|Reserva|C&A",
  "roupas",
  "camiseta|camiseta masculina|camiseta feminina|camiseta basica|camiseta preta|camiseta branca|camiseta algodao|camisa polo|calca jeans",
  2,
);
add("C&A", "calcados", "tenis asics|tenis nike|tenis olympikus|tenis fila|tenis adidas|tenis new balance");
add(
  "Bemol|Webcontinental",
  "calcados",
  "tenis nike|tenis asics|tenis new balance|tenis fila|tenis mizuno|tenis olympikus|tenis adidas",
);
add(
  "Bemol|Webcontinental",
  "roupas",
  "camiseta nike|camiseta adidas|camiseta fila|camiseta hering|camiseta masculina",
);
add(
  "Martins Fontes Paulista|Companhia das Letras|Livrarias Curitiba",
  "livros",
  "romance|livro|infantil|ficcao|manga|psicologia|classicos|literatura|harry potter|tolkien|agatha christie|economia|brasil|autoajuda|infantojuvenil",
);
add(
  "Brastemp|Consul|Electrolux",
  "casa",
  "geladeira|refrigerador|lavadora|fogao|microondas|cooktop|forno|freezer|lava loucas|ar condicionado",
);
add("Arno|Oster", "casa", "ventilador|liquidificador|cafeteira|fritadeira|air fryer|batedeira|sanduicheira");
add(
  "CASA&VIDEO|Bemol|Webcontinental",
  "casa",
  "brastemp|consul|electrolux|oster|arno|geladeira|lavadora|ventilador|air fryer|fogao",
);
add(
  "Motorola|CASA&VIDEO|Bemol|Webcontinental|Americanas",
  "celulares",
  "smartphone motorola|smartphone samsung|smartphone|iphone 16|galaxy|moto g",
);
add(
  "CASA&VIDEO|Bemol|Webcontinental|Americanas",
  "eletronicos",
  "fone jbl|smart tv|tv samsung|caixa de som jbl|televisor lg|headphone|fone de ouvido|tablet",
);
add(
  "CASA&VIDEO|Bemol|Webcontinental|Americanas",
  "informatica",
  "monitor|notebook|mouse logitech|teclado|ssd|impressora|headset|notebook lenovo|notebook dell|roteador",
);
add(
  "CASA&VIDEO|Bemol|Webcontinental|Ri Happy|Americanas",
  "games",
  "console|ps5|playstation|xbox|nintendo|controle dualsense",
);
add(
  "Ri Happy|PBKids|Alô Bebê|CASA&VIDEO|Americanas",
  "brinquedos",
  "lego|boneca|barbie|hot wheels|pelucia|quebra cabeca|jogo de tabuleiro|massinha|brinquedo educativo",
);
add(
  "Cobasi|Bemol|Webcontinental",
  "pets",
  "racao cachorro|racao gato|granplus|premier|pedigree|whiskas|areia gato",
);
add("Chilli Beans|C&A|Bemol", "acessorios", "relogio|oculos|mochila|bolsa");
add(
  "Americanas",
  "roupas",
  "camiseta hering|camiseta masculina|camiseta feminina|camiseta nike|camiseta adidas|camiseta olympikus|camiseta fila|camiseta new balance",
  2,
);
add(
  "Americanas",
  "calcados",
  "tenis nike|tenis fila|tenis adidas|tenis new balance|tenis asics|tenis mizuno|tenis olympikus",
  2,
);
const queue = [...jobs];
if (process.argv.includes("--apparel")) {
  queue.length = 0;
  queue.push([
    "Americanas",
    jobs.get("Americanas").filter((i) => i.category === "roupas" || i.category === "calcados"),
  ]);
}
const topics = {
  calcados: /\b(tenis|sapato|sandalia|chinelo|bota)\b/,
  roupas: /\b(camiseta|t shirt|camisa|calca|moletom|shorts|bermuda|regata)\b/,
  acessorios: /\b(bone|relogio|oculos|bolsa|mochila|carteira|pulseira)\b/,
  celulares: /^(smartphone|celular|apple iphone|iphone|motorola moto|samsung galaxy)\b/,
  eletronicos: /\b(tv|televisor|fone|headphone|caixa de som|tablet|soundbar)\b/,
  informatica: /\b(notebook|impressora|mouse|teclado|ssd|monitor|headset|roteador)\b/,
  casa: /\b(lavadora|lava loucas|geladeira|refrigerador|ar condicionado|freezer|forno|microondas|micro ondas|cooktop|fogao|ventilador|liquidificador|cafeteira|fritadeira|air fryer|batedeira|sanduicheira)\b/,
  games: /\b(console|playstation|ps5|ps4|xbox|nintendo|controle|dualsense)\b/,
  brinquedos: /\b(brinquedo|lego|boneca|barbie|hot wheels|pelucia|quebra cabeca|massinha|jogo|boneco)\b/,
  pets: /\b(racao|gatos?|caes|cachorro|pedigree|whiskas)\b/,
};
function accept(row, category) {
  if (!row.gtin || !row.image || row.title.length < 5 || /[<>]/.test(row.title)) return false;
  const n = normalize(row.title);
  if (
    /\b(arma|pistola|armazenadora|rifle|espada|espingarda|municao|batalha|airsoft|faca|nerf|tiro|revolver|guerra|militar|combate|erotico|sexo|sexy|sexual|intimo|lancador|adult[oa]s? 18|medicamento|suplemento|antipulgas|inseticida|usad[oa]|seminov[oa]|recondicionad[oa]|vitrine|refurbished|capa para|pelicula|troca de|consorcio)\b/.test(
      n,
    )
  )
    return false;
  if (category === "livros") return /^097[89]/.test(row.gtin);
  if (
    category === "casa" &&
    /para |peca|borracha|puxador|prateleira|valvula|acessorio|filtro|termostato|placa |gaveta|pe de|resistencia|painel |botao|rele|motor |dobradica|porta de|correia|protetor|tampa |cesto|caixa de|refil|vedacao|bomba|mangueira|adaptador/.test(
      n,
    )
  )
    return false;
  if (
    category === "celulares" &&
    /\b(para|capa|case|carregador|capinha|display|tela lcd|cabo|vidro|bateria)\b/.test(n)
  )
    return false;
  if (category === "games" && /cabo|suporte|kit |capa|carregador|bateria|headset|fone/.test(n)) return false;
  return topics[category]?.test(n);
}
async function fetchItems(store, spec, rows) {
  const cat = spec.category;
  const pageSize = spec.codes ? 24 : ["calcados", "roupas", "acessorios"].includes(cat) ? 10 : 20;
  const from = spec.page * pageSize;
  const q = spec.codes
    ? spec.codes.map((c) => "fq=alternateIds_Ean:" + encodeURIComponent(c)).join("&")
    : "ft=" + encodeURIComponent(spec.term);
  const data = await catalogData(
    "https://" + store.host + store.searchPath + "?" + q + "&_from=" + from + "&_to=" + (from + pageSize - 1),
    AbortSignal.timeout(8500),
  );
  const now = new Date().toISOString();
  for (const row of parseProducts(data, store, 36)) {
    if (rows.has(row.url) || !accept(row, cat)) continue;
    rows.set(row.url, { ...row, cat, observedAt: now });
  }
}
async function collect() {
  while (queue.length) {
    const [name, queries] = queue.shift(),
      store = catalogs.find((s) => s.name === name);
    const restrict = process.env.ONLY?.split("|");
    if (restrict && !restrict.includes(name)) continue;
    if (!store) throw Error(name);
    const output = dir + "/" + store.host + ".json",
      rows = new Map();
    let errors = 0,
      fails = 0;
    try {
      for (const row of JSON.parse(await readFile(output, "utf8"))) rows.set(row.url, row);
    } catch (e) {
      if (e.code !== "ENOENT") throw e;
    }
    for (const spec of queries) {
      try {
        await fetchItems(store, spec, rows);
        errors = 0;
      } catch (e) {
        if (!fails) console.log(name, e.message);
        fails++;
        if (e.cooldown || ++errors >= 2) break;
      }
      await wait(1350);
    }
    if (rows.size) await writeFile(output, JSON.stringify([...rows.values()]));
    console.log(name, rows.size, "falhas", fails);
  }
}
async function enrich() {
  const lookup = [];
  for (const name of jobs.keys()) {
    const store = catalogs.find((s) => s.name === name);
    try {
      lookup.push(...JSON.parse(await readFile(dir + "/" + store.host + ".json", "utf8")));
    } catch {}
  }
  function search(target, category, codes, max) {
    const known = new Set(lookup.filter((x) => x.source === target).map((x) => x.gtin));
    const all = [...new Set(codes)].filter((c) => c && !known.has(c)).slice(0, max);
    const queries = [];
    for (let i = 0; i < all.length; i += 20)
      queries.push({
        category,
        codes: all
          .slice(i, i + 20)
          .map((c) => (multi.split("|").includes(target) ? c : c.startsWith("0") ? c.slice(1) : c)),
        page: 0,
      });
    const row = queue.find(([s]) => s === target);
    if (row) row[1].push(...queries);
    else queue.push([target, queries]);
  }
  if (process.argv.includes("--sizes")) {
    for (const name of multi.split("|"))
      for (const cat of ["roupas", "calcados", "acessorios"])
        search(
          name,
          cat,
          lookup
            .filter((i) => i.cat === cat && i.source !== name && multi.split("|").includes(i.source))
            .map((i) => i.gtin),
          cat === "roupas" ? 320 : 240,
        );
    return;
  }
  if (process.env.SHIRT_MATCH === "1") {
    for (const s of ["Hering", "Olympikus", "Fila"]) {
      const codes = lookup
        .filter(
          (i) => i.source === "Bemol" && i.cat === "roupas" && normalize(i.brand).includes(normalize(s)),
        )
        .map((i) => i.gtin);
      search(s, "roupas", codes, 100);
    }
    return;
  }
  for (const [a, b] of [
    ["Martins Fontes Paulista", "Livrarias Curitiba"],
    ["Livrarias Curitiba", "Martins Fontes Paulista"],
  ]) {
    search(
      a,
      "livros",
      [
        ...extra
          .filter((p) => p.cat === "livros" && p.offers.some((o) => o.store === b))
          .map((p) => p.id.slice(5)),
        ...lookup.filter((i) => i.source === b).map((i) => i.gtin),
      ],
      a === "Martins Fontes Paulista" ? 920 : 360,
    );
  }
  for (const s of sports.split("|")) {
    for (const category of ["calcados", "roupas"]) {
      const items = lookup.filter(
        (o) => o.cat === category && o.source !== s && normalize(o.brand).includes(normalize(s)),
      );
      search(
        s,
        category,
        items.map((i) => i.gtin),
        180,
      );
    }
  }
  for (const s of ["Bemol", "Webcontinental", "CASA&VIDEO"]) {
    for (const cat of ["casa", "celulares", "eletronicos", "informatica", "games"]) {
      const rows = lookup.filter((i) => i.cat === cat && i.source !== s);
      search(
        s,
        cat,
        rows.map((i) => i.gtin),
        cat === "casa" ? 220 : 100,
      );
    }
  }
  for (const name of ["Artwalk", "Authentic Feet"]) {
    for (const category of ["calcados", "roupas"])
      search(
        name,
        category,
        lookup
          .filter((o) => o.cat === category && o.source !== name && multi.includes(o.source))
          .map((i) => i.gtin),
        320,
      );
  }
}
const second = process.argv.includes("--codes") || process.argv.includes("--sizes");
if (second) {
  queue.length = 0;
  await enrich();
}
if (second) {
  const pending = [...queue];
  queue.length = 0;
  async function match() {
    while (pending.length) {
      const [s, qs] = pending.shift(),
        store = catalogs.find((c) => c.name === s),
        rows = new Map();
      let failures = 0;
      for (const spec of qs) {
        try {
          await fetchItems(store, spec, rows);
          failures = 0;
        } catch (e) {
          if (e.cooldown || ++failures >= 2) break;
        }
        await wait(1500);
      }
      if (rows.size)
        await writeFile(dir + "/codes-" + store.host + ".json", JSON.stringify([...rows.values()]));
      console.log("GTIN", s, rows.size);
    }
  }
  await Promise.all(Array.from({ length: 4 }, match));
} else await Promise.all(Array.from({ length: 3 }, collect));
