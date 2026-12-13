import { suggestion } from "../js/search-terms.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import { compareOffers, gtin } from "../functions/_shared/identity.js";
import { createSearch } from "../functions/_shared/providers.js";
import { parseProducts, catalogData } from "../functions/_shared/vtex.js";
import { onRequestPost } from "../functions/api/search.js";
import { checkCatalog } from "../functions/_shared/catalog-links.js";
import products from "../components/products.json" with { type: "json" };
import extra from "../components/catalog-extra.json" with {type:"json"};
import { showcases } from "../js/showcases.js";
import { safeMarketplaceUrl } from "../functions/_shared/mercadolivre.js";

// Isolated test fixtures. None of these objects are imported by the application.
const code = "7908615015484";
const q = { query: "produto", category: "general", cep: "01001000" };
const item = (id, extra = {}) => ({
  id,
  gtin: code,
  currency: "BRL",
  title: "Produto 50 ml",
  price: 10,
  source: id,
  ...extra,
});
const run = (items, term = "produto") => compareOffers(items, term);
const grouped = (offers) => new Set(run(offers).map((i) => i.groupId)).size;

test("catálogo e produto em destaque pertencem à mesma categoria", () => {
  checkCatalog([...products,...extra]);
  for (const [cat, s] of Object.entries(showcases))
    assert.ok([...products,...extra].some((p) => p.cat === cat && p.id === s.product));
  for (const p of products) assert.ok(Object.hasOwn(showcases, p.cat));
});
test("GTIN com dígito verificador, sem misturar códigos ausentes ou inválidos", () => {
  assert.equal(gtin(code), "0" + code);
  for (const value of ["00000000", "7908615015483", "406813", null, "a"]) assert.equal(gtin(value), "");
  assert.equal(grouped([item("a"), item("b", { gtin: "0" + code })]), 1);
  assert.equal(grouped([item("a", { gtin: "" }), item("b", { gtin: "" })]), 2);
  assert.equal(grouped([item("a", { gtin: "406813" }), item("b", { gtin: "406813" })]), 2);
  assert.equal(run([item("a"), item("b", { gtin: "7899706186698" })], code).length, 1);
});
test("marca, modelo, tamanho, cor, estado e medidas conflitantes impedem mesclagem", () => {
  for (const field of ["model", "brand", "size", "color", "condition"])
    assert.equal(grouped([item("a", { [field]: "a" }), item("b", { [field]: "b" })]), 2);
  for (const [a, b] of [
    ["Loção 50ml", "Loção 52 ml"],
    ["aparelho 110V", "aparelho 220V"],
    ["Fralda 38 un", "Fralda 32 unidades"],
    ["iPhone 16 128 GB", "iPhone 16e 128GB"],
    ["PC 8GB", "PC 16GB"],
    ["kit creme", "creme"],
  ])
    assert.equal(grouped([item("x", { title: a }), item("y", { title: b })]), 2, a);
  assert.equal(grouped([item("a", { color: "azul" }), item("b"), item("c", { color: "verde" })]), 2);
});
test("busca dá prioridade à versão exata, sem confundir acessórios", () => {
  const out = run(
    ["iPhone 16e 128GB", "Capa para iPhone 16 128GB", "iPhone 16 128GB", "iPhone 16 Pro 128GB"].map(
      (title, i) => item(String(i), { title, gtin: "", price: i + 1 }),
    ),
    "iPhone 16 128 GB",
  );
  assert.deepEqual(
    out.map((x) => x.related),
    [false, true, true, true],
  );
  assert.equal(out[0].id, "2");
});
test("não aceita preços inválidos, outra moeda ou duplicatas", () => {
  const bad = [0, -1, NaN, null, Infinity, 12.004].map((price, i) => item("i" + i, { price }));
  assert.deepEqual(
    run([...bad, item("f", { currency: "EUR" }), item("a"), item("a")]).map((i) => i.id),
    ["a"],
  );
});
test("adaptador VTEX valida estoque, host, imagem, vendedor e moeda", () => {
  const store = { host: "example.com", cdn: "loja", name: "Test" };
  const sku = {
    itemId: "12",
    ean: code,
    images: [{ imageUrl: "https://invalid.example/arquivos/ids/11/p.jpg" }],
    sellers: [
      {
        sellerId: "1",
        commertialOffer: { Price: 12, IsAvailable: true, AvailableQuantity: 1, ListPrice: 14 },
      },
    ],
  };
  const p = { productName: "Produto", linkText: "produto", items: [sku] };
  const [actual] = parseProducts([p], store);
  assert.equal(actual.url, "https://example.com/produto/p?skuId=12");
  assert.equal(actual.image, null);
  assert.equal(actual.currency, "BRL");
  assert.equal(actual.listPrice, 14);
  assert.equal(actual.shipping, null);
  assert.equal(parseProducts([{ ...p, linkText: "//other" }], store).length, 0);
  sku.sellers[0].commertialOffer.IsAvailable = false;
  assert.equal(parseProducts([p], store).length, 0);
  assert.equal(safeMarketplaceUrl("https://mercadolivre.com.br.example.com"), "");
});
test("cache agrupa chamadas públicas, mantém horário e expira sem repassar CEP", async () => {
  let n = 0,
    time = 1000;
  const search = createSearch({ ttl: 300, now: () => time });
  const all = [
    {
      name: "A",
      search: async ({ cep }) => {
        assert.equal(cep, "");
        n++;
        return [item("a")];
      },
    },
  ];
  const [a, b] = await Promise.all([search(all, q), search(all, q)]);
  assert.equal(n, 1);
  assert.deepEqual(a.items, b.items);
  assert.ok(a.items[0]);
  time += 200;
  assert.deepEqual((await search(all, q)).items, a.items);
  time += 120;
  await search(all, q);
  assert.equal(n, 2);
});
test("consulta personalizada nunca reutiliza CEP ou frete", async () => {
  const seen = [];
  const all = [
    {
      name: "X",
      personalized: true,
      search: ({ cep }) => {
        seen.push(cep);
        return [];
      },
    },
  ];
  const search = createSearch();
  await search(all, q);
  await search(all, { ...q, cep: "" });
  assert.deepEqual(seen, [q.cep, ""]);
});
test("falha de uma loja e timeout preservam ofertas das demais e permitem recuperação", async () => {
  let time = 1000;
  const search = createSearch({ timeout: 20, now: () => time });
  const all = [
    { name: "A", search: () => [item("a")] },
    {
      name: "B",
      search: () => {
        throw Error("internal");
      },
    },
    { name: "C", search: () => new Promise(() => {}) },
  ];
  const out = await search(all, q);
  assert.deepEqual(out.unavailable, ["B", "C"]);
  assert.equal(out.items.length, 1);
  time += 5100;
  all[1].search = () => [item("b")];
  assert.equal((await search(all.slice(0, 2), q)).items.length, 2);
});
function post(data, headers = {}, ip = "local") {
  const request = new Request("http://localhost/api/search", {
    method: "POST",
    headers: { "content-type": "application/json", "cf-connecting-ip": ip, ...headers },
    body: typeof data === "string" ? data : JSON.stringify(data),
  });
  return onRequestPost({ request, env: {} });
}
test("HTTP rejeita origens indevidas, mídia inválida, corpo longo e entradas inválidas", async () => {
  assert.equal((await post({ q: "valid" }, { origin: "https://other.example" })).status, 403);
  assert.equal((await post({ q: "valid" }, { "content-type": "text/plain" })).status, 415);
  assert.equal((await post("x".repeat(2049))).status, 413);
  for (const x of [
    "bad",
    { q: "\uD800a" },
    { q: 42 },
    { q: "a" },
    { q: "a\nb" },
    { q: "teste", category: "nope" },
    { q: "teste", cep: "11" },
  ])
    assert.equal((await post(x)).status, 400);
});
test("proteção por janela retorna 429 e não revela detalhes internos", async () => {
  for (let i = 0; i < 30; i++) assert.equal((await post({}, {}, "limit")).status, 400);
  const res = await post({}, {}, "limit");
  assert.equal(res.status, 429);
  assert.deepEqual(await res.json(), { error: "too_many_requests" });
});

test("sugestão de digitação não altera códigos e não escolhe termos ambíguos", () => {
  const words = new Set(["iphone", "tablet", "adidas", "preto", "prato"]);
  assert.equal(suggestion("iphnoe 16", words), "iphone 16");
  assert.equal(suggestion("iphone A5600", words), "");
  assert.equal(suggestion("prito", words), "");
});

test("espera após resposta 429 da fonte também vale para outra consulta", async () => {
  let time = 0,
    n = 0;
  const search = createSearch({ now: () => time });
  const all = [
    {
      name: "T",
      search: () => {
        n++;
        throw Object.assign(Error(), { cooldown: 60000 });
      },
    },
  ];
  await search(all, q);
  time += 10000;
  await search(all, { ...q, query: "outra" });
  assert.equal(n, 1);
  time += 50001;
  await search(all, q);
  assert.equal(n, 2);
});

test("fabricante de fralda só equivale à marca explícita com código e tamanho compatíveis", () => {
  const a = item("a", { title: "Fralda Pampers G 38 unidades", brand: "Procter & Gamble Brasil" });
  const b = item("b", { title: "Fralda Pampers G 38 un", brand: "Pampers" });
  assert.equal(grouped([a, b]), 1);
  assert.equal(grouped([a, { ...b, title: "Fralda Pampers M 38 un" }]), 2);
  assert.equal(grouped([a, { ...b, title: "Fralda G 38 un", brand: "Outro" }]), 2);
});

test("a consulta aceita o modo manual do Worker e recusa redirecionamento da loja",async(t)=>{
  const mock=t.mock.method(globalThis,"fetch",async (_url,options)=>{
    assert.equal(options.redirect,"manual");
    return new Response(null,{status:302,headers:{location:"https://example.org/outro"}});
  });
  await assert.rejects(catalogData(new URL("https://example.org/loja")),/catalog_unavailable/);
  assert.equal(mock.mock.callCount(),1);
});
