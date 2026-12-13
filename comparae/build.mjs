import {selectedProduct} from "./js/retail.js";
import {catalogs} from "./functions/_shared/vtex.js";
import { build, transform } from "esbuild";
import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { checkCatalog } from "./functions/_shared/catalog-links.js";
import { showcases, poster, thumbnail } from "./js/showcases.js";
import { publish } from "./lib/publish.mjs";

const catalog = JSON.parse(await readFile("components/products.json", "utf8"));
const extended=JSON.parse(await readFile("components/catalog-extra.json","utf8"));
const complete=[...catalog,...extended];
checkCatalog(complete);
for(const p of extended){
 const img=new URL(p.photo);
 if(!catalogs.some(c=>img.origin==="https://"+c.cdn+".vteximg.com.br")||!/^\/arquivos\/ids\/\d+-480-480\//.test(img.pathname)||!Object.hasOwn(showcases,p.cat))throw Error("Item inválido "+p.id);
}
const packed=extended.map(selectedProduct).filter(Boolean).map(p=>[p.id,p.cat,p.name,p.detail,p.search,p.photo,p.date,p.offers.map(({store,price,url,note,gtin,...metadata})=>[store,price,url,note,...(Object.keys(metadata).length?[metadata]:[])]),p.brand||"",p.offers.findIndex(o=>o.url===p.credit)]);
await writeFile("assets/catalog-extra.js","window.ComparaeExtra="+JSON.stringify(packed)+";");
console.log("Catálogo",complete.length,"produtos",complete.reduce((n,p)=>n+p.offers.length,0),"ofertas");
for (const p of catalog) if (!Object.hasOwn(showcases, p.cat)) throw Error("Categoria inválida em " + p.id);
for (const [id, { product }] of Object.entries(showcases)) {
  if (!complete.some((p) => p.cat === id && p.id === product))
    throw Error("Produto inválido na vitrine " + id);
}



await build({
  entryPoints: ["storefront.tsx"],
  loader:{".svg":"dataurl"},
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
const visible = catalog.map(selectedProduct).filter(Boolean).map(p=>p.cat==="delivery"?{...p,offers:[]}:p);
for (const p of catalog) {
  if(visible.some(item=>p.id===item.id)) continue;
  // Keep old links usable without serving stale, unselected retailers.
  const dir="dist/produto/"+p.id+"/";
  await mkdir(dir,{recursive:true});
  await writeFile(dir+"index.html", '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Comparaê</title><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=/categoria/'+p.cat+'/"><a href="/categoria/'+p.cat+'/">Ver produtos da categoria</a></html>');
}
const list = visible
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
  "assets/catalog-extra.js",
  "assets/comparae.css",
  "assets/municipios.json",

  ...Object.keys(showcases).map(thumbnail),
  "assets/closing-tiles.css",
  "assets/favicon.svg",
  "assets/unavailable.svg",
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
await publish(visible);
// Preserve links to the former combined fashion category.
await mkdir("dist/categoria/moda", { recursive: true });
await writeFile(
  "dist/categoria/moda/index.html",
  '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Moda | Comparaê</title><link rel="icon" href="/assets/favicon.svg"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=/#buscar=moda"><a href="/#buscar=moda">Ver produtos de moda</a></html>',
);
