import { build, transform } from "esbuild";
import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { checkCatalog } from "./functions/_shared/catalog-links.js";
import { showcases, poster, thumbnail } from "./js/showcases.js";
import { publish } from "./lib/publish.mjs";

const catalog = JSON.parse(await readFile("components/products.json", "utf8"));
checkCatalog(catalog);
for (const p of catalog) if (!Object.hasOwn(showcases, p.cat)) throw Error("Categoria inválida em " + p.id);
for (const [id, { product }] of Object.entries(showcases)) {
  if (!catalog.some((p) => p.cat === id && p.id === product))
    throw Error("Produto inválido na vitrine " + id);
}

await build({
  entryPoints: ["components/room-model.js"],
  outfile: "assets/casa.js",
  bundle: true,
  format: "iife",
  globalName: "ComparaeRoom",
  minify: true,
  legalComments: "eof",
});

await build({
  entryPoints: ["storefront.tsx"],
  outfile: "assets/comparae.js",
  bundle: true,
  minify: true,
  define: { "process.env.NODE_ENV": '"production"' },
  legalComments: "eof",
});

const escape = (text) =>
  String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const link = (url) => (new URL(url).protocol === "https:" ? escape(url) : "#");
const list = catalog
  .map(
    (
      p,
    ) => `<article class="live-group"><h2><a href="index.html#produto/${escape(p.id)}">${escape(p.name)}</a></h2>
<p>${escape(p.detail)} · ${p.date ? "Consulta de " + escape(p.date.split("-").reverse().join("/")) + ", sem entrega ou taxas" : "Consulte as lojas"}</p>
${p.offers.map((o) => `<a class="offer" href="${link(o.url)}" rel="noreferrer">${escape(o.store)} · ${escape(o.note)} <b>${o.price.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</b></a>`).join("")}
<a class="link-action" href="https://www.google.com/search?q=${encodeURIComponent(p.name)}">Pesquisar nas lojas</a></article>`,
  )
  .join("\n");
await writeFile(
  "catalogo.html",
  `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="description" content="Catálogo simplificado com referências de preços por loja e unidade."><meta name="robots" content="noindex, follow"><title>Catálogo simplificado | Comparaê</title><link rel="stylesheet" href="css/style.css"></head><body><main class="page-width inner"><a class="link-action" href="index.html">Voltar ao Comparaê</a><h1>Preços de referência</h1>${list}</main></body></html>`,
);

// Keep server functions, build tooling and local configuration outside the public root.
const files = new Set([
  "_headers",
  "index.html",
  "catalogo.html",
  "cadastro.html",
  "admin-connect.html",
  "termos.html",
  "privacidade.html",
  "devolucoes.html",
  "css/style.css",
  "js/cadastro.js",
  "js/connect-mercadolivre.js",
  "assets/comparae.js",
  "assets/comparae.css",
  "assets/casa.js",
  ...Object.keys(showcases).flatMap((id) => [poster(id), poster(id, true), thumbnail(id)]),
  "assets/closing-tiles.css",
  "assets/favicon.svg",
  "assets/vitrine.webp",
  "assets/roboto-flex-home.woff2",
  "assets/roboto-flex-LICENSE.txt",
  ...[
    "dm-sans.woff2",
    "dm-mono.woff2",
    "headphones.jpg",
    "sneakers.jpg",
    "chair.jpg",
    "laptop.jpg",
    "camera.jpg",
    "watch.jpg",
  ].map((file) => "assets/closing/" + file),
]);
for (const { photo } of catalog) {
  if (!/^assets\/(?:[a-z0-9-]+\/)*[a-z0-9-]+\.(?:png|jpg|webp)$/.test(photo))
    throw Error("Invalid catalog image path");
  files.add(photo);
}
for (const file of files) {
  await mkdir("dist/" + dirname(file), { recursive: true });
  await copyFile(file, "dist/" + file);
}
const css = await Promise.all(
  ["assets/closing-tiles.css", "assets/comparae.css", "css/style.css"].map((file) => readFile(file, "utf8")),
);
const compact = await transform(css.join("\n").replace('@charset "UTF-8";', ""), {
  loader: "css",
  minify: true,
});
await writeFile("dist/css/storefront.css", compact.code);
await publish(catalog);
// Preserve links to the former combined fashion category.
await mkdir("dist/categoria/moda", { recursive: true });
await writeFile(
  "dist/categoria/moda/index.html",
  '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Moda | Comparaê</title><link rel="icon" href="/assets/favicon.svg"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=/#buscar=moda"><a href="/#buscar=moda">Ver produtos de moda</a></html>',
);
