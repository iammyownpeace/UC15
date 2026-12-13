import { readdirSync, readFileSync, writeFileSync, copyFileSync, mkdirSync, statSync } from "node:fs";
import { dirname, extname } from "node:path";
import { gzipSync } from "node:zlib";
import {selectedProduct} from "../js/retail.js";
import raw from "../components/products.json" with { type: "json" };
import entries from "../components/catalog-extra.json" with { type: "json" };
import { tools } from "../js/pages.js";

// Build a separate source tree. No server, credentials, private databases or local profiles.
const products=raw.map(selectedProduct).filter(Boolean), extra=entries.map(selectedProduct).filter(Boolean);
const out = "site-public/";
writeFileSync(out+"components/products.json", JSON.stringify(products));
for (const file of [
  "js/retail.js",
  "functions/api/search.js",
  "functions/api/prices.js",
  "functions/_shared/approved.json",
  ...[
    "partners",
    "item",
    "vtex",
    "identity",
    "providers",
    "mercadolivre",
    "meli-search",
    "catalog-links",
  ].map((x) => "functions/_shared/" + x + ".js"),
]) {
  mkdirSync(dirname(out + file), { recursive: true });
  copyFileSync(file, out + file);
}
const types = {
  html: "text/html",
  css: "text/css",
  js: "text/javascript",
  json: "application/json",
  txt: "text/plain",
  svg: "image/svg+xml",
  xml: "application/xml",
  jpg: "image/jpeg",
  webp: "image/webp",
  png: "image/png",
  woff2: "font/woff2",
};
const assets = {};
const allowed = new Set([
  "index.html",
  "cadastro.html",
  "catalogo.html",
  "privacidade.html",
  "termos.html",
  "devolucoes.html",
  "sitemap.xml",
  "robots.txt",
  "llms.txt",
  "js/cadastro.js",
  "css/storefront.css",
  "css/style.css",
  ...["comparar", "como-funciona", "produtos", ...Object.keys(tools).filter((x) => x !== "painel")].map(
    (x) => x + "/index.html",
  ),
]);
for (const item of readdirSync("dist", { recursive: true })) {
  const path = item.replaceAll("\\", "/");
  if(path.startsWith("produto/") && !raw.some(p=>p.id===path.split("/")[1]))continue;
  if (/^assets\/(?:vitrines\/|casa(?:-mobile)?\.(?:js|webp)$)/.test(path)) continue;
  if (!allowed.has(path) && !/^((produto|categoria)\/[\w-]+\/index\.html|assets\/[\w./-]+)$/.test(path))
    continue;
  const src = "dist/" + path;
  if (!statSync(src).isFile() || path === "assets/roboto-flex.woff2") continue;
  const ext = extname(path).slice(1),
    type = types[ext],
    compressed = /^(html|css|js|json|txt|svg|xml)$/.test(ext);
  if (!type) throw Error("Verifique a extensão de " + path);
  const bytes = readFileSync(src);
  assets["/" + path] = [
    type + (compressed ? "; charset=utf-8" : ""),
    compressed,
    (compressed ? gzipSync(bytes, { level: 9 }) : bytes).toString("base64"),
  ];
}
const headers = Object.fromEntries(
  [...readFileSync("dist/_headers", "utf8").matchAll(/^  ([\w-]+): (.+)$/gm)].map(([, k, v]) => [k, v]),
);
if (!headers["Content-Security-Policy"] || !assets["/assets/catalog-extra.js"])
  throw Error("Recrie o pacote antes de publicar");
const ids = [...products.map((p) => p.id), ...extra.map((p) => p.id)];
if (ids.some((id) => !id) || new Set(ids).size !== ids.length) throw Error("IDs inválidos");
// Partition a slim server index. Cold requests only decode the partitions they actually use.
const chunks = {};
for (const { id, cat, offers } of extra) {
  (chunks[id.slice(-2)] ??= []).push([id, cat, offers.map((o) => [o.store, o.url, o.sellerId, o.note])]);
}
const lookup = Object.fromEntries(
  Object.entries(chunks).map(([key, rows]) => [
    key,
    gzipSync(JSON.stringify(rows), { level: 9 }).toString("base64"),
  ]),
);
writeFileSync(
  out + "bundle.js",
  Object.entries({ assets, headers, ids, lookup })
    .map(([name, obj]) => "export const " + name + "=" + JSON.stringify(obj) + ";")
    .join("\n"),
);
console.log(Object.keys(assets).length + " arquivos públicos e " + ids.length + " fichas.");
