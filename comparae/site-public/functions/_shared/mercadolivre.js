let refreshInFlight = null;

export function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      "content-security-policy": "default-src 'none'; frame-ancestors 'none'",
      "referrer-policy": "no-referrer",
    },
  });
}

export function integrationReady(env) {
  return Boolean(env.MELI_TOKENS && env.MELI_APP_ID && env.MELI_CLIENT_SECRET && env.MELI_REDIRECT_URI);
}

export async function accessToken(env, forceRefresh = false) {
  if (!integrationReady(env)) return { error: "not_configured" };

  const tokens = await env.MELI_TOKENS.get("credentials", { type: "json" });
  if (!tokens?.refresh_token) return { error: "not_connected" };

  const stillValid = tokens.expires_at && tokens.expires_at > Date.now() + 60_000;
  if (!forceRefresh && stillValid && tokens.access_token) {
    return { token: tokens.access_token };
  }

  if (refreshInFlight) return refreshInFlight;

  refreshInFlight = refreshToken(env, tokens);
  try {
    return await refreshInFlight;
  } finally {
    refreshInFlight = null;
  }
}

async function refreshToken(env, tokens) {
  const form = new URLSearchParams({
    grant_type: "refresh_token",
    client_id: env.MELI_APP_ID,
    client_secret: env.MELI_CLIENT_SECRET,
    refresh_token: tokens.refresh_token,
  });

  let response;
  try {
    response = await fetch("https://api.mercadolibre.com/oauth/token", {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(6000),
      headers: { "content-type": "application/x-www-form-urlencoded", accept: "application/json" },
      body: form,
    });
  } catch {
    return { error: "provider_unavailable" };
  }

  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.access_token || !result.refresh_token) {
    if (result.error === "invalid_grant") {
      await env.MELI_TOKENS.delete("credentials");
      return { error: "reauthorization_required" };
    }
    return { error: "token_refresh_failed" };
  }

  const updatedTokens = {
    access_token: result.access_token,
    refresh_token: result.refresh_token,
    expires_at: Date.now() + Number(result.expires_in || 0) * 1000,
  };
  await env.MELI_TOKENS.put("credentials", JSON.stringify(updatedTokens));
  return { token: updatedTokens.access_token };
}

export function safeMarketplaceUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol === "http:") url.protocol = "https:";
    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      url.port ||
      !/(^|\.)mercadolivre\.com\.br$/i.test(url.hostname)
    )
      return "";
    return url.toString();
  } catch {
    return "";
  }
}
