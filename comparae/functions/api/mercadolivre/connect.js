import { jsonResponse, integrationReady } from "../../_shared/mercadolivre.js";

async function sameSecret(left, right) {
  if (!left || !right || left.length > 1024) return false;
  const encoder = new TextEncoder();
  const [leftHash, rightHash] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(left)),
    crypto.subtle.digest("SHA-256", encoder.encode(right)),
  ]);
  const a = new Uint8Array(leftHash);
  const b = new Uint8Array(rightHash);
  let difference = 0;
  for (let index = 0; index < a.length; index += 1) difference |= a[index] ^ b[index];
  return difference === 0;
}

export async function onRequestPost({ request, env }) {
  const origin = request.headers.get("origin");
  const target = new URL(request.url);
  if (
    origin !== target.origin ||
    (target.protocol !== "https:" && !["localhost", "127.0.0.1"].includes(target.hostname))
  ) {
    return jsonResponse({ error: "origin_denied" }, 403);
  }
  if (!integrationReady(env) || !env.MELI_SETUP_KEY) return jsonResponse({ error: "not_configured" }, 503);

  const setupKey = request.headers.get("x-setup-key") || "";
  if (!(await sameSecret(setupKey, env.MELI_SETUP_KEY))) return jsonResponse({ error: "unauthorized" }, 401);

  const stateBytes = crypto.getRandomValues(new Uint8Array(32));
  const state = Array.from(stateBytes, (value) => value.toString(16).padStart(2, "0")).join("");
  await env.MELI_TOKENS.put(`oauth-state:${state}`, "1", { expirationTtl: 600 });

  const authorizationUrl = new URL("https://auth.mercadolivre.com.br/authorization");
  authorizationUrl.searchParams.set("response_type", "code");
  authorizationUrl.searchParams.set("client_id", env.MELI_APP_ID);
  authorizationUrl.searchParams.set("redirect_uri", env.MELI_REDIRECT_URI);
  authorizationUrl.searchParams.set("state", state);

  const reply = jsonResponse({ authorizationUrl: authorizationUrl.toString() });
  const secure = target.protocol === "https:" ? "; Secure" : "";
  reply.headers.set(
    "Set-Cookie",
    "comparae_setup=" +
      state +
      "; Max-Age=600; HttpOnly; SameSite=Lax; Path=/api/mercadolivre/callback" +
      secure,
  );
  return reply;
}
