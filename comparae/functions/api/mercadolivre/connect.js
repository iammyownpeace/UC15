import { jsonResponse, integrationReady } from "../../_shared/mercadolivre.js";

async function sameSecret(left, right) {
  if (!left || !right || left.length !== right.length) return false;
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
  if (origin && origin !== new URL(request.url).origin) return jsonResponse({ error: "origin_denied" }, 403);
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

  return jsonResponse({ authorizationUrl: authorizationUrl.toString() });
}
