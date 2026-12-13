import {barcode} from "../_shared/identity.js";
import { jsonResponse } from "../_shared/mercadolivre.js";
import { providers, search } from "../_shared/providers.js";

// Local to each worker instance. Do not keep IPs or queries beyond the current window.
const counts = new Map();
let windowEnd = 0;
function tooManyRequests(key) {
  if (Date.now() >= windowEnd) {
    counts.clear();
    windowEnd = Date.now() + 60000;
  }
  if (!counts.has(key) && counts.size >= 4096) return true;
  const count = (counts.get(key) || 0) + 1;
  counts.set(key, count);
  return count > 30;
}

const allowedCategories = new Set([
  "general",
  "technology",
  "fashion",
  "beauty",
  "home",
  "pets",
  "grocery",
  "pharmacy",
  "books",
  "baby",
  "sports",
  "automotive",
  "toys",
]);

async function readBody(request) {
  const reader = request.body?.getReader();
  if (!reader) throw Error("invalid_body");
  const bytes = new Uint8Array(2048);
  let length = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (length + value.length > bytes.length) {
      void reader.cancel().catch(() => {});
      return undefined;
    }
    bytes.set(value, length);
    length += value.length;
  }
  return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes.subarray(0, length)));
}

export async function onRequestPost(context) {
  const { request, env } = context;
  const origin = request.headers.get("origin");
  if (
    (origin && origin !== new URL(request.url).origin) ||
    request.headers.get("sec-fetch-site") === "cross-site"
  ) {
    return jsonResponse({ error: "origin_denied" }, 403);
  }
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    return jsonResponse({ error: "invalid_type" }, 415);
  }
  if (Number(request.headers.get("content-length")) > 2048)
    return jsonResponse({ error: "invalid_query" }, 413);
  const key = context.local ? "local" : request.headers.get("cf-connecting-ip") || "anonymous";
  if (tooManyRequests(key)) return jsonResponse({ error: "too_many_requests" }, 429);
  let body;
  try {
    body = await readBody(request);
    if (body === undefined) return jsonResponse({ error: "invalid_query" }, 413);
  } catch {
    return jsonResponse({ error: "invalid_query" }, 400);
  }
  const query = typeof body?.q === "string" ? body.q.trim() : "";
  const cep = body?.cep ?? "";
  if (
    query.length < 2 ||
    query.length > 100 ||
    /[\x00-\x1f\x7f\ud800-\udfff]/u.test(query) ||
    typeof cep !== "string" ||
    (cep && !/^\d{8}$/.test(cep)) ||
    !allowedCategories.has(body?.category ?? "general")
  ) {
    return jsonResponse({ error: "invalid_query" }, 400);
  }

  const result = await search(providers(env ?? {}), {
    query: barcode(query)||query.replace(/\s+/g, " "),
    category: body.category ?? "general",
    cep,
  });
  if (result.sources.length === result.unavailable.length)
    return jsonResponse({ error: "catalogs_unavailable", unavailable: result.unavailable }, 502);
  return jsonResponse(result);
}
