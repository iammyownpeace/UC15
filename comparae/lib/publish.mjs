import { mkdir, readFile, writeFile } from "node:fs/promises";
import { categoryNames, pageInfo, publicPath, sections,tools,privatePages } from "../js/pages.js";

const origin = new URL(process.env.SITE_URL || process.env.CF_PAGES_URL || "http://127.0.0.1:8789");
if (
  (origin.protocol !== "https:" && origin.origin !== "http://127.0.0.1:8789") ||
  origin.pathname !== "/" ||
  origin.search ||
  origin.hash ||
  origin.username ||
  origin.password
)
  throw Error("Use a origem HTTPS do site em SITE_URL, sem caminho.");
const site = origin.origin;
const measurement = process.env.GA4_ID || "";
const verification = process.env.GOOGLE_SITE_VERIFICATION || "";
if (measurement && !/^G-[A-Z0-9]{5,24}$/.test(measurement)) throw Error("GA4_ID inválido");
if (verification && !/^[\w-]{8,160}$/.test(verification)) throw Error("GOOGLE_SITE_VERIFICATION inválido");

const esc = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const anchor = (route, label) =>
  '<a class="link-action" href="' + publicPath(route) + '">' + esc(label) + "</a>";
const list = (items) =>
  "<ul>" + items.map((p) => "<li>" + anchor("produto/" + p.id, p.name) + "</li>").join("") + "</ul>";

function fallback(route, catalog, item) {
  const back = anchor("inicio", "Comparaê");
  if (item) {
    const prices = item.cat==="delivery" ? "<p>Informe a cidade ou o CEP para consultar os cardápios locais.</p>" : item.offers
      .map(
        (o) =>
          '<a class="offer" href="' +
          esc(o.url) +
          '" rel="noreferrer">' +
          esc(o.store) +
          " · " +
          esc(o.note) +
          " <b>" +
          o.price.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }) +
          "</b></a>",
      )
      .join("");
    return (
      back +
      anchor("categoria/" + item.cat, categoryNames[item.cat]) +
      "<h1>" +
      esc(item.name) +
      "</h1><p>" +
      esc(item.detail) +
      "</p><p>Preços de referência de " +
      esc(item.date.split("-").reverse().join("/")) +
      ', sem frete ou taxas.</p><div class="live-group">' +
      prices +
      "</div>"
    );
  }
  if (route.startsWith("categoria/")) {
    const id = route.split("/")[1];
    return back + "<h1>" + esc(categoryNames[id]) + "</h1>" + list(catalog.filter((p) => p.cat === id));
  }
  if (Object.hasOwn(tools,route)) return back+"<h1>"+esc(tools[route])+"</h1><p>"+esc(pageInfo(route,catalog).description)+"</p>"+anchor("catalogo","Ver catálogo");
  if (route === "como-funciona" || route === "comparar")
    return (
      back +
      "<h1>" +
      (route === "comparar" ? "Comparar produtos" : "Como funciona") +
      "</h1><p>" +
      esc(pageInfo(route, catalog).description) +
      "</p>" +
      anchor("catalogo", "Ver produtos")
    );
  return (
    back +
    "<h1>" +
    (route === "inicio" ? "Compare preços. Pague menos." : "Catálogo de produtos") +
    "</h1>" +
    anchor("catalogo", "Ver catálogo") +
    Object.entries(categoryNames)
      .map(([id, name]) => anchor("categoria/" + id, name))
      .join("") +
    list(route === "inicio" ? catalog.slice(0, 8) : catalog) +
    '<a class="link-action" href="catalogo.html">Preços sem JavaScript</a>'
  );
}

export async function publish(catalog) {
  const template = await readFile("index.html", "utf8");
  const routes = [
    ...sections,
    ...Object.keys(categoryNames).map((id) => "categoria/" + id),
    ...catalog.map((p) => "produto/" + p.id),
  ];
  for (const route of routes) {
    const path = publicPath(route);
    if (!/^\/(?:[\w-]+\/)*$/.test(path)) throw Error("Rota inválida " + path);
    const meta = pageInfo(route, catalog);
    const item = catalog.find((p) => route === "produto/" + p.id);
    const tags = [
      privatePages.includes(route) && '<meta name="robots" content="noindex" />',
      '<link rel="preload" as="font" href="assets/closing/dm-sans.woff2" type="font/woff2" crossorigin />',
      '<meta name="site-origin" content="' + site + '" />',
      '<meta property="og:url" content="' + site + path + '" />',
      '<link rel="canonical" href="' + site + path + '" />',
      verification &&
        route === "inicio" &&
        '<meta name="google-site-verification" content="' + verification + '" />',
      measurement && '<meta name="ga4-id" content="' + measurement + '" />',
    ]
      .filter(Boolean)
      .join("\n    ");
    const preload = route === "inicio" ? "assets/iphone-16.webp" : item?.photo;
    const html = template
      .replace(
        /<link rel="stylesheet" href="assets\/closing-tiles.css"[^>]*>[\s\S]*?<link rel="stylesheet" href="css\/style.css"[^>]*>/,
        '<link rel="stylesheet" href="css/storefront.css" />',
      )
      .replace('<meta charset="utf-8" />', '<meta charset="utf-8" />\n    <base href="/" />')
      .replace(/<title>[^<]*<\/title>/, () => "<title>" + esc(meta.title) + "</title>")
      .replace(
        /<meta\s+name="description"[^>]*>/,
        () => '<meta name="description" content="' + esc(meta.description) + '" />',
      )
      .replace(
        /<meta\s+property="og:(title|description|image)"[^>]*>/g,
        (_, key) =>
          '<meta property="og:' +
          key +
          '" content="' +
          esc(key === "image" ? site + "/" + meta.image : meta[key]) +
          '" />',
      )
      .replace(/<link rel="canonical"[^>]*>\s*<!-- public metadata -->/, () => tags)
      .replace(/<link rel="preload" as="image"[^>]*>/, () =>
        preload ? '<link rel="preload" as="image" href="' + esc(preload) + '" fetchpriority="high" />' : "",
      )
      .replace(/assets\/(catalog-extra|comparae)\.js"/g, "assets/$1.js?v=region-1\"")
      .replace(
        /<main class="page-width start">[\s\S]*?<\/main>/,
        () => '<main class="page-width inner">' + fallback(route, catalog, item) + "</main>",
      );
    await mkdir("dist" + path, { recursive: true });
    await writeFile("dist" + path + "index.html", html);
  }
  const legal = ["privacidade", "termos", "devolucoes"];
  for (const name of legal) {
    const file = "dist/" + name + ".html";
    const html = (await readFile(file, "utf8")).replace(/<link rel="canonical"[^>]*>/g, "");
    await writeFile(
      file,
      html.replace("</head>", '<link rel="canonical" href="' + site + "/" + name + '.html" /></head>'),
    );
  }
  const paths = [...routes.filter(r=>!privatePages.includes(r)).map(publicPath), ...legal.map((name) => "/" + name + ".html")];
  const sitemap =
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    paths.map((path) => "  <url><loc>" + esc(site + path) + "</loc></url>").join("\n") +
    "\n</urlset>\n";
  const robots = "User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: " + site + "/sitemap.xml\n";
  const llms = [
    "# Comparaê",
    "",
    "> Comparador brasileiro de preços de produtos e refeições. A compra acontece na loja ou no aplicativo de entrega.",
    "",
    "Os preços estão em reais e podem mudar. A data de referência ou o horário de consulta acompanha cada preço. Frete, condições de pagamento e taxas variam por loja e unidade.",
    "",
    "## Como usar",
    "",
    "- [Catálogo](" + site + "/produtos/)",
    "- [Comparar produtos](" + site + "/comparar/)",
    "- [Origem dos preços](" + site + "/como-funciona/)",
    "",
    "## Categorias",
    "",
    ...Object.entries(categoryNames).map(
      ([id, name]) => "- [" + name + "](" + site + "/categoria/" + id + "/)",
    ),
    "",
    "## Produtos",
    "",
    ...catalog.map((p) => "- [" + p.name + "](" + site + "/produto/" + p.id + "/)"),
    "",
    "## Políticas",
    "",
    ...legal.map((name) => "- [" + name + "](" + site + "/" + name + ".html)"),
    "",
  ].join("\n");
  for (const [name, data] of Object.entries({
    "sitemap.xml": sitemap,
    "robots.txt": robots,
    "llms.txt": llms,
  })) {
    await writeFile("dist/" + name, data);
    await writeFile(name, data);
  }
  if (measurement) {
    const policy = (await readFile("_headers", "utf8"))
      .replace("script-src 'self'", "script-src 'self' https://www.googletagmanager.com")
      .replace(
        "connect-src 'self'",
        "connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com",
      )
      .replace(
        "img-src 'self'",
        "img-src 'self' https://*.google-analytics.com https://www.googletagmanager.com",
      );
    await writeFile("dist/_headers", policy);
  }
  console.log(
    paths.length + " páginas em " + site + " · Analytics " + (measurement ? "opcional" : "desativado"),
  );
}
