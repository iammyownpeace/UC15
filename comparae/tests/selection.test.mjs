import { test } from "node:test";
import assert from "node:assert/strict";
import { gtin } from "../functions/_shared/identity.js";
import { selectedProduct, profile, alternatives, hasAlternative, diversify } from "../js/selection.js";
import base from "../components/products.json" with { type: "json" };
import extra from "../components/catalog-extra.json" with { type: "json" };
const catalog = base.concat(extra),
  selected = catalog.map(selectedProduct).filter(Boolean);
test("todas as categorias de varejo têm comparações em lojas distintas", () => {
  const checked = new Set();
  for (const p of selected) {
    if (p.cat === "delivery" || p.offers.length < 2) continue;
    assert.equal(new Set(p.offers.map((o) => o.store)).size, p.offers.length);
    checked.add(p.cat);
    if (p.id.startsWith("gtin-")) for (const o of p.offers) assert.equal("gtin-" + gtin(o.gtin), p.id);
  }
  assert.equal(checked.size, 13);
});
test("tênis e camisetas têm diversos modelos e as alternativas são de outras lojas", () => {
  for (const kind of ["tenis", "camiseta"]) {
    const products = selected.filter((p) => profile(p).kind === kind && p.offers.length >= 2);
    assert.ok(new Set(products.map((p) => profile(p).shape)).size >= 20);
    assert.ok(products.some((p) => p.offers.length >= 3));
    const top = diversify(products).slice(0, 12);
    assert.equal(new Set(top.map((p) => profile(p).shape)).size, 12);
    for (const p of top) {
      const list = alternatives(p, catalog, 6);
      assert.equal(hasAlternative(p, catalog), list.length > 0);
      for (const row of list) {
        assert.notEqual(row.p.id, p.id);
        assert.equal(profile(row.p).kind, kind);
        assert.ok(!p.offers.some((o) => o.store === row.offer.store));
        if (profile(p).size && profile(row.p).size) assert.equal(profile(row.p).size, profile(p).size);
      }
    }
  }
});
test("a curadoria exclui lojas fora da categoria e não combina refeições", () => {
  const p = { id: "fixture", cat: "roupas", offers: [{ store: "Cobasi" }, { store: "Hering" }] };
  assert.deepEqual(selectedProduct(p).offers, [{ store: "Hering" }]);
  assert.deepEqual(
    alternatives(
      base.find((p) => p.cat === "delivery"),
      catalog,
    ),
    [],
  );
});
