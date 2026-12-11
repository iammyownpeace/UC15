import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { onRequestPost } from "./functions/api/search.js";

const origin = "http://127.0.0.1:8789";
const types = { html: "text/html; charset=utf-8", js: "text/javascript; charset=utf-8", css: "text/css; charset=utf-8", png: "image/png", jpg: "image/jpeg", webp: "image/webp", svg: "image/svg+xml", woff2: "font/woff2" };

createServer(async (req, res) => {
  try {
    const { pathname } = new URL(req.url, origin);
    if (pathname === "/api/search" && req.method === "POST") {
      let body = "";
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 2048) { res.writeHead(413).end(); return; }
      }
      const request = new Request(origin + pathname, { method: "POST", body });
      const reply = await onRequestPost({ request, env: {} });
      res.writeHead(reply.status, Object.fromEntries(reply.headers)).end(await reply.text());
      return;
    }
    const file = pathname === "/" ? "/index.html" : pathname;
    if (req.method !== "GET" || !/^\/(?:[\w-]+\.html|(?:js|css|assets)\/(?:[\w-]+\/)*[\w.-]+)$/.test(file)) {
      res.writeHead(404).end();
      return;
    }
    const data = await readFile(new URL("." + file, import.meta.url));
    res.writeHead(200, { "Content-Type": types[file.split(".").pop()] || "application/octet-stream" }).end(data);
  } catch (error) {
    res.writeHead(error.code === "ENOENT" ? 404 : 500).end();
  }
}).listen(8789, "127.0.0.1", () => console.log("Comparaê em " + origin));
