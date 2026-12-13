import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cityAt, cities, municipality, localMenu } from "../js/delivery.js";
import { selectedProduct, popularStore } from "../js/retail.js";
import { providers } from "../functions/_shared/providers.js";
import { providersFor } from "../js/stores.js";
import { showcases, thumbnail } from "../js/showcases.js";
import products from "../components/products.json" with { type: "json" };
const borders = JSON.parse(readFileSync(new URL("../assets/municipios.json", import.meta.url)));
const meals = products.filter((p) => p.cat === "delivery");
const nuggets = meals.find((p) => p.id === "mcnuggets");
test("a mesma porção só tem unidades da cidade e UF selecionadas", () => {
  const stores = (city, state) =>
    localMenu(nuggets, municipality({ city, state }))
      .offers.map((o) => o.store)
      .sort();
  assert.deepEqual(stores("sao paulo", "SP"), ["Capão Redondo", "D’avó"]);
  assert.deepEqual(stores("Francisco Morato", "SP"), ["Francisco Morato"]);
  assert.deepEqual(stores("Campinas", "sp"), ["Av. das Amoreiras", "Rua Jasmim"]);
  assert.deepEqual(stores("Rio de Janeiro", "RJ"), [
    "Estrada de Jacarepaguá",
    "Largo do Machado",
    "Suburbana",
  ]);
  for (const pair of [
    [undefined, undefined],
    ["", "SP"],
    ["São Paulo", "RJ"],
    ["Santos", "SP"],
  ])
    assert.deepEqual(stores(...pair), []);
  const invalid = { ...nuggets, offers: [{ ...nuggets.offers[0], url: "https://unknown.example" }] };
  assert.deepEqual(localMenu(invalid, nuggets.offers[0].cityId).offers, []);
});
test("nenhuma unidade, valor ou link de cardápio vaza para outra cidade", () => {
  const branches = new Map();
  for (const meal of meals) {
    assert.equal(localMenu(meal).offers.length, 0);
    assert.ok(!localMenu(meal).credit.includes("99app.com/"));
    let count = 0;
    for (const code of Object.keys(cities)) {
      const p = localMenu(meal, code);
      for (const o of p.offers) {
        assert.equal(o.cityId, code);
        if (branches.has(o.url)) assert.equal(branches.get(o.url), code);
        branches.set(o.url, code);
        count++;
      }
      if (p.credit.includes("99app.com/")) assert.ok(p.offers.some((o) => o.url === p.credit));
    }
    assert.equal(count, meal.offers.length);
  }
  assert.deepEqual(new Set(branches.values()), new Set(Object.keys(cities)));
  assert.ok(branches.size >= 28);
});
test("GPS usa os limites municipais do IBGE e não assume a cidade mais próxima", () => {
  const locate = (latitude, longitude) => cityAt({ latitude, longitude }, borders);
  assert.deepEqual(locate(-23.55, -46.63), ["São Paulo", "SP"]);
  assert.deepEqual(locate(-23.46, -46.53), ["Guarulhos", "SP"]);
  assert.deepEqual(locate(-22.91, -47.06), ["Campinas", "SP"]);
  assert.deepEqual(locate(-22.91, -43.18), ["Rio de Janeiro", "RJ"]);
  assert.equal(locate(-3.1, -60.02), null);
  assert.equal(locate(0, 0), null);
});
test("a busca e a ficha respeitam a seleção de redes", () => {
  assert.ok(providers({}).every((p) => popularStore(p.name)));
  assert.equal(selectedProduct({cat:"brinquedos",offers:[{store:"Ri Happy",merchant:"Webcontinental Marketplace"}]}),null);
  for (const store of ["Webcontinental", "Bemol", "CASA&VIDEO", "Drogaria Venancio"])
    assert.equal(popularStore(store), false);
  assert.deepEqual(
    selectedProduct(products.find((p) => p.id === "pampers")).offers.map((o) => o.store),
    ["Drogarias Pacheco", "Drogaria São Paulo"],
  );
  assert.deepEqual(
    providersFor("McNuggets", {}, "food").map((x) => x.name),
    ["iFood", "Rappi", "99Food", "Restaurantes próximos"],
  );
});
test("14 categorias usam fotos locais, sem ícones da maquete anterior", () => {
  assert.equal(Object.keys(showcases).length, 14);
  for (const id of Object.keys(showcases)) {
    assert.ok(!thumbnail(id).includes("vitrines/"));
    assert.ok(readFileSync(new URL("../" + thumbnail(id), import.meta.url)).length > 3000);
  }
});
