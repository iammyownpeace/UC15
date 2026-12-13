// Run explicitly, outside the deterministic test suite. A real upstream failure must remain visible.
import assert from "node:assert/strict";
import { onRequestPost } from "../functions/api/search.js";
import { onRequestGet } from "../functions/api/prices.js";
import { gtin } from "../functions/_shared/identity.js";
import products from "../components/products.json" with { type: "json" };

let comparisons = 0;
for (const [q, category] of [
  ["CeraVe", "pharmacy"],
  ["7908615015484", "pharmacy"],
  ["iPhone 16 128 GB", "technology"],
  ["Pampers Confort Sec", "baby"],
]) {
  const request = new Request("http://localhost/api/search", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ q, category }),
  });
  const result = await onRequestPost({ request, env: {}, local: true });
  const { items = [], unavailable } = await result.json();
  const groups = Object.values(Object.groupBy(items, (i) => i.groupId)).filter(
    (group) => new Set(group.map((i) => i.source)).size > 1,
  );
  console.log(
    q,
    result.status,
    items.length,
    "ofertas",
    new Set(items.map((i) => i.source)).size,
    "lojas",
    groups.length,
    "grupos entre lojas",
    "sem resposta",
    unavailable,
  );
  assert.equal(result.status, 200);
  assert.ok(items.length);
  for (const item of items) {
    assert.ok(item.price > 0 && item.available && item.currency === "BRL");
    assert.equal(new URL(item.url).protocol, "https:");
    assert.ok(Number.isFinite(Date.parse(item.checkedAt)));
    if (gtin(q)) assert.equal(item.gtin, gtin(q));
  }
  for (const group of groups) {
    assert.ok(group.every((item) => item.gtin === group[0].gtin && gtin(item.gtin)));
    assert.equal(group[0].price, Math.min(...group.map((i) => i.price)));
  }
  comparisons += groups.length;
}
assert.ok(comparisons > 0, "Nenhuma comparação entre lojas foi confirmada");
const prices = await (await onRequestGet()).json();
console.log(prices.results.length, "respostas para", prices.attempted, "cotações cadastradas");
assert.ok(prices.results.length);
for (const x of prices.results)
  assert.ok(products.some((p) => x.id === p.id && p.offers.some((o) => o.url === x.url && o.seller)));
