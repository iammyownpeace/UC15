import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { Readable } from "node:stream";
import { gzipSync } from "node:zlib";
import { jsonResponse } from "./functions/_shared/mercadolivre.js";
import { onRequestPost } from "./functions/api/search.js";
import { createPlatform } from "./lib/platform.mjs";
let platform;

const origin = "http://127.0.0.1:8789";
const types = {
  html: "text/html; charset=utf-8",
  js: "text/javascript; charset=utf-8",
  css: "text/css; charset=utf-8",
  png: "image/png",
  jpg: "image/jpeg",
  webp: "image/webp",
  svg: "image/svg+xml",
  woff2: "font/woff2",
  txt: "text/plain; charset=utf-8",
  xml: "application/xml; charset=utf-8",
};
const policy = await readFile(new URL("./dist/_headers", import.meta.url), "utf8");
const headers = [...policy.matchAll(/^  ([\w-]+): (.+)$/gm)];

createServer({ requestTimeout: 15000, headersTimeout: 10000 }, async (req, res) => {
  for (const [, key, value] of headers) res.setHeader(key, value);
  const host = req.headers.host;
  if (!["127.0.0.1:8789", "localhost:8789"].includes(host)) return res.writeHead(403).end();
  function sendJson(reply) {
    return reply
      .text()
      .then((body) => res.writeHead(reply.status, Object.fromEntries(reply.headers)).end(body));
  }
  try {
    const target = new URL(req.url, "http://" + host);
    if (target.origin !== "http://" + host) return res.writeHead(400).end();
    const { pathname } = target;
    if(/^\/api\/(?:account|history|assistant|admin)$/.test(pathname))return await platform.handle(req,res,target);
    const methods = { "/api/prices": "GET", "/api/search": "POST" };
    if (Object.hasOwn(methods, pathname) && req.method !== methods[pathname]) {
      res.setHeader("Allow", methods[pathname]);
      return await sendJson(jsonResponse({ error: "method_not_allowed" }, 405));
    }
    if (pathname === "/api/prices" && req.method === "GET") {
      const reply = jsonResponse(await platform.refresh());
      await sendJson(reply);
      return;
    }
    if (pathname === "/api/search" && req.method === "POST") {
      const request = new Request(target, {
        method: "POST",
        headers: req.headers,
        body: Readable.toWeb(req),
        duplex: "half",
      });
      const reply = await onRequestPost({ request, env: {}, local: true });
      platform.logSearch(await reply.clone().json());
      await sendJson(reply);
      return;
    }
    const file = pathname.endsWith("/") ? pathname + "index.html" : pathname;
    if (
      !["GET", "HEAD"].includes(req.method) ||
      !/^\/(?:[\w-]+\.html|(?:produtos|comparar|como-funciona|planos|conta|alertas|ferramentas|orcamento|carrinho|lens|setup|ia|lojas|painel|(?:produto|categoria)\/[\w-]+)\/index\.html|(?:robots|llms)\.txt|sitemap\.xml|(?:js|css|assets)\/(?:[\w-]+\/)*[\w.-]+)$/.test(
        file,
      )
    ) {
      return res.writeHead(404).end();
    }
    const type = types[file.split(".").pop()];
    if (typeof type !== "string") return res.writeHead(404).end();
    const data = await readFile(new URL("./dist" + file, import.meta.url));
    const gzip =
      data.byteLength > 900 &&
      /^(text\/|application\/(javascript|xml)|image\/svg)/.test(type) &&
      /(?:^|,\s*)gzip(?:,|$)/i.test(req.headers["accept-encoding"] ?? "");
    res.setHeader("Vary", "Accept-Encoding");
    if (gzip) res.setHeader("Content-Encoding", "gzip");
    res
      .writeHead(200, { "Content-Type": type, "Cache-Control": "no-cache" })
      .end(req.method === "HEAD" ? undefined : gzip ? gzipSync(data) : data);
  } catch (error) {
    if (req.url.startsWith("/api/"))
      return await sendJson(jsonResponse({ error: "service_unavailable" }, 503));
    res.writeHead(error.code === "ENOENT" ? 404 : 500).end();
  }
}).listen(8789, "127.0.0.1", () => {
  platform=createPlatform();
  const refresh=()=>platform.refresh().catch(()=>console.warn("Atualização de preços indisponível."));
  platform.ready.then(()=>{console.log("Comparaê em "+origin);refresh();setInterval(refresh,15*60000).unref()}).catch(e=>console.error("Falha no banco local",e.message));
});
