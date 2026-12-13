import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { gtin, barcode, compareOffers } from "../functions/_shared/identity.js";
import { createPartnerProviders, fromAwin, commercial } from "../functions/_shared/partners.js";
import { productIndex, readShipping, itemRequest, inspectOffer } from "../functions/_shared/item.js";
import { catalogs, vtexProviders } from "../functions/_shared/vtex.js";
import { showcases } from "../js/showcases.js";
import saved from "../components/products.json" with { type: "json" };
import extra from "../components/catalog-extra.json" with { type: "json" };

const base = {
  title: "Fone BT 550",
  source: "A",
  model: "BT 550",
  brand: "Marca",
  mpn: "X5577",
  id: "1",
  price: 100,
  currency: "BRL",
};
const same = (a, b) =>
  new Set(
    compareOffers(
      [
        { ...base, ...a },
        { ...base, ...b, id: "2" },
      ],
      "",
    ).map((x) => x.groupId),
  ).size === 1;
test("identidade forte, semelhança incompleta, ISBN, GTIN, variantes e entrega", () => {
  assert.equal(barcode("0-306-40615-2"), "09780306406157");
  assert.equal(barcode("0-306-40615-3"), "");
  assert.equal(barcode("978-0-306-40615-7"), "09780306406157");
  assert.equal(same({}, {}), true);
  assert.equal(same({ mpn: null }, { mpn: null }), false);
  assert.equal(same({ title: "Fone BT 550 XL" }, {}), false);
  const code = gtin("7899706186698");
  for (const [a, b] of [
    ["Console PS4", "Console PS5"],
    ["Fone", "Capa Fone"],
    ["Celular 4G", "Celular 5G"],
    ["Tênis 35", "Tênis 36"],
    ["8GB 512GB", "16GB 512GB"],
  ])
    assert.equal(same({ gtin: code, title: a }, { gtin: code, title: b }), false);
  assert.equal(same({ gtin: code, delivery: true }, { gtin: code, delivery: true }), false);
  assert.equal(compareOffers([{ ...base, available: false }], "").length, 0);
  assert.equal(
    compareOffers(
      [1, 2].map((id) => ({ ...base, id, gtin: code, sharedSku: "rh:10", sellerId: "1" })),
      "",
    ).length,
    1,
  );
});
test("cobertura real das 14 categorias e um adaptador para cada catálogo", () => {
  assert.equal(Object.keys(showcases).length, 14);
  const all = saved.concat(extra);
  const index = productIndex(all);
  for (const p of extra) {
    assert.ok(index.has(p.id));
    assert.ok(showcases[p.cat]);
    assert.ok(p.offers.every((o) => !o.rating || (o.rating > 0 && o.rating <= 5)));
  }
  assert.ok(!saved.filter((p) => p.cat === "delivery").some((p) => index.has(p.id)));
  assert.equal(new Set(vtexProviders.map((v) => v.name)).size, catalogs.length);
  for (const name of [
    "Hering",
    "Alô Bebê",
    "Motorola",
    "Época Cosméticos",
    "Authentic Feet",
    "Chilli Beans",
    "PBKids",
  ])
    assert.ok(
      extra.some((p) => p.offers.some((o) => o.store === name)),
      name,
    );
});
test("a leitura vincula SKU, URL, EAN e vendedor e rejeita outra variante", async (t) => {
  const store = catalogs.find((s) => s.name === "Bemol");
  const ref = {
    sku: "12",
    store,
    code: gtin("7899706186698"),
    seller: "1",
    url: "https://www.bemol.com.br/item/p?skuId=12",
  };
  const sale = { IsAvailable: true, AvailableQuantity: 1, Price: 30, ListPrice: 50 };
  const item = {
    itemId: "12",
    ean: "7899706186698",
    sellers: [{ sellerId: "1", sellerName: "Bemol", commertialOffer: sale }],
  };
  const data = [
    {
      productName: "Exemplo",
      linkText: "item",
      items: [item],
      "Média de avaliação": ["4,2"],
      allSpecifications: ["Cor"],
      Cor: ["Azul"],
    },
  ];
  t.mock.method(globalThis, "fetch", async () => Response.json(data));
  const result = await inspectOffer(ref);
  assert.equal(result.price, 30);
  assert.equal(result.rating, 4.2);
  assert.equal(result.fields.Cor, "Azul");
  assert.equal(await inspectOffer({ ...ref, code: "123" }), null);
  assert.equal(await inspectOffer({ ...ref, seller: "9" }), null);
  sale.AvailableQuantity = 0;
  assert.equal((await inspectOffer(ref)).available, false);
});
test("frete válido só para a própria oferta e uma unidade, sem misturar retirada", () => {
  const delivery = { price: 1290, deliveryChannel: "delivery", shippingEstimate: "3bd" };
  const payload = {
    items: [{ id: "5", seller: "1", quantity: 1, sellingPrice: 15590 }],
    logisticsInfo: [{ itemIndex: 0, slas: [{ price: 0, deliveryChannel: "pickup-in-point" }, delivery] }],
  };
  assert.equal(readShipping(payload, "5", "1", 155.9).cost, 12.9);
  assert.equal(readShipping(payload, "5", "1", 155.99), null);
  assert.equal(readShipping(payload, "5", "2", 155.9), null);
  delivery.price = 0;
  assert.equal(readShipping(payload, "5", "1", 155.9).cost, 0);
});
const root = "https://example.org";
const req = (data, origin = root, headers = {}) =>
  new Request(root + "/api/item", {
    method: "POST",
    body: JSON.stringify(data),
    headers: { origin, "content-type": "application/json", ...headers },
  });
test("a consulta por ficha recusa origem externa, produto arbitrário, CEP e lote inválidos", async () => {
  const index = new Map([["a", []]]);
  assert.equal((await itemRequest(req({ ids: ["a"] }, "https://other.example"), index)).status, 403);
  for (const body of [
    { ids: ["https://example.org"] },
    { ids: ["a"], cep: "abc" },
    { ids: Array(5).fill("a") },
    { ids: ["a", "a"], cep: "01001000" },
  ])
    assert.equal((await itemRequest(req(body), index)).status, 400);
});
test("feed autorizado lê apenas BRL e destino permitido, respeita validade e não eleva comissão", async () => {
  const input = {
    id: "10",
    title: "Tênis",
    link: "https://www.adidas.com.br/tenis",
    gtin: "7899706186698",
    condition: "new",
    price: "100.00 BRL",
    sale_price: "80.00 BRL",
    sale_price_effective_date: "2026-12-01/2026-12-31",
    availability: "in_stock",
  };
  const now = "2026-12-13T14:00:00Z";
  const offer = fromAwin(input, "79926", now);
  assert.equal(offer.price, 80);
  assert.equal(fromAwin({ ...input, link: "https://other.example/x" }, "79926", now), undefined);
  assert.equal(fromAwin({ ...input, price: "10 USD" }, "79926", now), undefined);
  assert.equal(fromAwin(input, "17662", now), undefined);
  assert.equal(fromAwin(input, "79926", "2027-03-11T12:00:00Z").price, 100);
  assert.throws(() => fromAwin({ error: true }, "79926", now));
  assert.equal(createPartnerProviders([offer], () => Date.parse(now) + 86400001).length, 0);
  const [provider] = createPartnerProviders([offer], () => Date.parse(now));
  assert.equal((await provider.search({ query: "tenis" })).length, 1);
  const entries = compareOffers(
    [
      { ...offer, commission: 999 },
      { ...offer, price: 75, id: "cheaper", commission: 0 },
    ],
    "Tênis",
  );
  assert.equal(entries[0].id, "cheaper");
});
test("clique exige oferta conhecida, conversão exige assinatura e data válidas", async () => {
  let clicks = 0,
    sales = 0;
  const db = { click: () => clicks++, convert: () => sales++ };
  const entries = [{ id: "id", advertiser: "79926", expires: Date.now() + 10000 }];
  const secret = "x".repeat(48);
  const accept = (r) => commercial(r, secret, db, entries);
  assert.equal((await accept(req({ action: "click", id: "id" }))).status, 200);
  assert.equal((await accept(req({ action: "click", id: "x" }))).status, 400);
  assert.equal(clicks, 1);
  const payload = {
    action: "conversion",
    at: Date.now(),
    advertiser: "79926",
    transaction: "tx-123",
    commission: 100,
  };
  const sig = () => createHmac("sha256", secret).update(JSON.stringify(payload)).digest("hex");
  assert.equal((await accept(req(payload))).status, 403);
  assert.equal((await accept(req(payload, root, { "x-partner-signature": sig() }))).status, 200);
  payload.at -= 310000;
  assert.equal((await accept(req(payload, root, { "x-partner-signature": sig() }))).status, 403);
  assert.equal(sales, 1);
});
