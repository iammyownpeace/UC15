import { jsonResponse, integrationReady } from "../../_shared/mercadolivre.js";

function responsePage(title, message, status = 200) {
  const html = `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${title}</title><body style="font:16px system-ui,sans-serif;max-width:620px;margin:12vh auto;padding:24px;color:#192333"><h1>${title}</h1><p>${message}</p><p><a href="/">Voltar ao Comparaê</a></p></body></html>`;
  return new Response(html, {
    status,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      "referrer-policy": "no-referrer",
      "content-security-policy":
        "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'",
    },
  });
}

export async function onRequestGet({ request, env }) {
  if (!integrationReady(env))
    return responsePage("Integração não configurada", "A configuração de servidor ainda está incompleta.", 503);

  const url = new URL(request.url);
  const state = url.searchParams.get("state") || "";
  const code = url.searchParams.get("code") || "";
  if (!/^[a-f0-9]{64}$/.test(state))
    return responsePage(
      "Conexão não autorizada",
      "O estado da autorização é inválido. Inicie a conexão novamente.",
      400,
    );

  const stateKey = `oauth-state:${state}`;
  const cookies = (request.headers.get("cookie") || "").split(";").map((part) => part.trim());
  if (!cookies.includes("comparae_setup=" + state)) {
    return responsePage(
      "Conexão não autorizada",
      "Reinicie a conexão no mesmo navegador e domínio do painel.",
      403,
    );
  }
  const validState = await env.MELI_TOKENS.get(stateKey);
  await env.MELI_TOKENS.delete(stateKey);
  if (!validState)
    return responsePage(
      "Conexão expirada",
      "Inicie a autorização novamente pelo painel privado de conexão.",
      400,
    );
  if (!code)
    return responsePage(
      "Autorização não concluída",
      "O Mercado Livre não retornou um código de autorização.",
      400,
    );

  const form = new URLSearchParams({
    grant_type: "authorization_code",
    client_id: env.MELI_APP_ID,
    client_secret: env.MELI_CLIENT_SECRET,
    code,
    redirect_uri: env.MELI_REDIRECT_URI,
  });

  let response;
  try {
    response = await fetch("https://api.mercadolibre.com/oauth/token", {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(8000),
      headers: { "content-type": "application/x-www-form-urlencoded", accept: "application/json" },
      body: form,
    });
  } catch {
    return responsePage(
      "Mercado Livre indisponível",
      "Não foi possível concluir a autorização agora. Tente novamente mais tarde.",
      502,
    );
  }

  const tokenData = await response.json().catch(() => ({}));
  if (!response.ok || !tokenData.access_token || !tokenData.refresh_token) {
    return responsePage(
      "Falha na autorização",
      "Não foi possível concluir a conexão. Verifique o aplicativo e a URL de retorno cadastrada.",
      502,
    );
  }

  await env.MELI_TOKENS.put(
    "credentials",
    JSON.stringify({
      access_token: tokenData.access_token,
      refresh_token: tokenData.refresh_token,
      expires_at: Date.now() + Number(tokenData.expires_in || 0) * 1000,
    }),
  );

  return new Response(null, {
    status: 303,
    headers: {
      "set-cookie":
        "comparae_setup=; Path=/api/mercadolivre/callback; Max-Age=0; HttpOnly; SameSite=Lax" +
        (url.protocol === "https:" ? "; Secure" : ""),
      location: "/?catalogo=conectado",
      "referrer-policy": "no-referrer",
      "cache-control": "no-store",
    },
  });
}
