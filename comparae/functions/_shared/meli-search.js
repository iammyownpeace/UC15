import { accessToken, jsonResponse, safeMarketplaceUrl } from "./mercadolivre.js";

const marketplaceHeaders = (token) => ({ authorization: `Bearer ${token}`, accept: "application/json" });

async function mapLimit(values, limit, mapper) {
  const results = new Array(values.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, values.length) }, async () => {
    while (true) {
      const index = next++;
      if (index >= values.length) return;
      results[index] = await mapper(values[index]);
    }
  });
  await Promise.all(workers);
  return results;
}

export async function searchMercadoLivre({ request, env }) {
  let body;
  try {
    const rawBody = await request.text();
    if (rawBody.length > 2048) return jsonResponse({ error: "invalid_query" }, 413);
    body = JSON.parse(rawBody);
  } catch {
    return jsonResponse({ error: "invalid_query" }, 400);
  }

  const query = (typeof body?.q === "string" ? body.q : "").trim();
  const cep = typeof body?.cep === "string" ? body.cep.replace(/\D/g, "") : "";
  if (query.length < 2 || query.length > 100 || (cep && !/^\d{8}$/.test(cep))) {
    return jsonResponse({ error: "invalid_query" }, 400);
  }

  let auth = await accessToken(env);
  if (auth.error) {
    const status = auth.error === "not_configured" || auth.error === "not_connected" ? 503 : 502;
    return jsonResponse({ error: auth.error }, status);
  }

  async function authorizedFetch(url) {
    if (authorizationFailure) return new Response(null, { status: 401 });
    let response = await fetch(url, { headers: marketplaceHeaders(auth.token) });
    if (response.status === 401) {
      const refreshed = await accessToken(env, true);
      if (refreshed.error) {
        authorizationFailure = refreshed.error;
        return response;
      }
      auth = refreshed;
      response = await fetch(url, { headers: marketplaceHeaders(auth.token) });
      if (response.status === 401) authorizationFailure = "reauthorization_required";
    }
    return response;
  }

  let authorizationFailure = "";

  const searchUrl = new URL("https://api.mercadolibre.com/sites/MLB/search");
  searchUrl.searchParams.set("q", query);
  searchUrl.searchParams.set("limit", "12");
  searchUrl.searchParams.set("sort", "price_asc");

  let response;
  try {
    response = await authorizedFetch(searchUrl);
  } catch {
    return jsonResponse({ error: "provider_unavailable" }, 502);
  }
  if (!response.ok) {
    return jsonResponse({ error: authorizationFailure || (response.status === 403 ? "provider_denied" : "provider_error") }, 502);
  }

  const data = await response.json().catch(() => null);
  if (!data || !Array.isArray(data.results)) {
    return jsonResponse({ error: "invalid_provider_response" }, 502);
  }

  const candidates = data.results.map((item) => {
    const url = safeMarketplaceUrl(item.permalink);
    const price = Number(item.price);
    const id = String(item.id || "");
    if (!/^MLB\d+$/.test(id) || !url || item.price === null || item.price === undefined || item.price === "" || !Number.isFinite(price) || price < 0) return null;
    return {
      id,
      title: String(item.title || "Produto do Mercado Livre").slice(0, 240),
      listingPrice: price,
      price,
      originalPrice: null,
      promotion: false,
      promotionType: "",
      currency: "BRL",
      url,
      seller: String(item.seller?.nickname || "").slice(0, 80),
      store: String(item.official_store_name || "").slice(0, 80),
      condition: item.condition === "new" || item.condition === "used" ? item.condition : "",
      freeShipping: Boolean(item.shipping?.free_shipping),
      shipping: null,
      deliveredTotal: null,
    };
  }).filter(Boolean);

  const enriched = await mapLimit(candidates, 4, async (item) => {
    const saleUrl = new URL(`https://api.mercadolibre.com/items/${item.id}/sale_price`);
    saleUrl.searchParams.set("context", "channel_marketplace");
    try {
      const saleResponse = await authorizedFetch(saleUrl);
      if (saleResponse.ok) {
        const sale = await saleResponse.json();
        const amount = sale.amount === null || sale.amount === undefined || sale.amount === "" ? Number.NaN : Number(sale.amount);
        const regularAmount = sale.regular_amount === null || sale.regular_amount === undefined || sale.regular_amount === "" ? Number.NaN : Number(sale.regular_amount);
        if (Number.isFinite(amount) && amount >= 0) {
          item.price = amount;
          if (Number.isFinite(regularAmount) && regularAmount > amount) {
            item.originalPrice = regularAmount;
            item.promotion = true;
            item.promotionType = String(sale.metadata?.promotion_type || "").slice(0, 40);
          }
        }
      }
    } catch {
      // Keep the current listing price if the separate sale-price resource is unavailable.
    }

    if (cep) {
      const shippingUrl = new URL(`https://api.mercadolibre.com/items/${item.id}/shipping_options`);
      shippingUrl.searchParams.set("zip_code", cep);
      try {
        const shippingResponse = await authorizedFetch(shippingUrl);
        if (shippingResponse.ok) {
          const shippingData = await shippingResponse.json();
          const options = Array.isArray(shippingData.options) ? shippingData.options : [];
          const validOptions = options.filter((option) => {
            const cost = option.cost === null || option.cost === undefined || option.cost === "" ? Number.NaN : Number(option.cost);
            return Number.isFinite(cost) && cost >= 0 && (!option.currency_id || option.currency_id === "BRL");
          });
          const displayedOptions = validOptions.filter((option) => option.display !== "optional");
          const choices = displayedOptions.length ? displayedOptions : validOptions;
          choices.sort((a, b) => Number(a.cost) - Number(b.cost));
          const cheapest = choices[0];
          if (cheapest) {
            const shippingCost = Number(cheapest.cost);
            item.shipping = {
              cost: shippingCost,
              currency: "BRL",
              method: String(cheapest.name || "Entrega").slice(0, 80),
              deliveryDate: String(cheapest.estimated_delivery_time?.date || "").slice(0, 40),
            };
            item.freeShipping = shippingCost === 0;
            item.deliveredTotal = item.price + shippingCost;
          }
        }
      } catch {
        // A missing quote stays unknown and is never represented as free shipping.
      }
    }
    return item;
  });

  if (authorizationFailure) return jsonResponse({ error: authorizationFailure }, 502);

  enriched.sort((a, b) => {
    if (cep) {
      if (a.deliveredTotal === null && b.deliveredTotal !== null) return 1;
      if (b.deliveredTotal === null && a.deliveredTotal !== null) return -1;
      if (a.deliveredTotal !== null && b.deliveredTotal !== null) return a.deliveredTotal - b.deliveredTotal;
    }
    return a.price - b.price;
  });

  return jsonResponse({
    source: "Mercado Livre",
    fetchedAt: new Date().toISOString(),
    destinationCep: cep || null,
    orderedBy: cep ? "delivered_total" : "product_price",
    items: enriched,
  });
}
