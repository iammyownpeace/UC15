(() => {
  const searchInput = document.querySelector("#search-query");
  const searchButton = document.querySelector("#search-submit");
  const searchStatus = document.querySelector("#search-status");
  const resultsPanel = document.querySelector("#search-results");
  const resultsTitle = document.querySelector("#search-results-title");
  const resultsContext = document.querySelector("#search-results-context");
  const resultsGrid = document.querySelector("#retail-result-grid");
  const liveCatalog = document.querySelector("#live-catalog");
  const liveCatalogStatus = document.querySelector("#live-catalog-status");
  const liveProductGrid = document.querySelector("#live-product-grid");
  const locationDialog = document.querySelector("#location-dialog");
  const locationButton = document.querySelector("[data-open-location]");
  const locationPostalCode = document.querySelector("#location-postal-code");
  const locationSummary = document.querySelector("#location-summary");
  const cepForm = document.querySelector("#cep-form");
  const cepInput = document.querySelector("#cep-input");
  const locationStatus = document.querySelector("#location-status");
  const geoButton = document.querySelector("#use-geolocation");

  const currentLocation = { cep: "", city: "", state: "", district: "", coords: null };
  const normalize = (value) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let liveSearchController = null;
  let liveSearchVersion = 0;
  let activeSearchQuery = "";
  let activeSearchCategory = "general";
  const cardOfferQueue = [];
  let cardOfferQueueRunning = false;


  function placeLabel() {
    return [currentLocation.district, currentLocation.city, currentLocation.state].filter(Boolean).join(", ");
  }

  function withQuery(url, key, value) {
    const target = new URL(url);
    target.searchParams.set(key, value);
    return target.toString();
  }

  function siteSearch(domain, query, place = "") {
    return `https://www.google.com/search?q=${encodeURIComponent(`site:${domain} ${query} ${place}`.trim())}`;
  }

  function categoryFor(query, requestedCategory = "") {
    if (requestedCategory) return requestedCategory;
    const text = normalize(query);
    if (/\b(burger king|subway|whopper|big king|chicken jr|teriyaki|italiano|frango defumado)\b/.test(text)) return "food";
    if (/\b(big mac|mcchicken|quarterao|mcmelt|mccrispy|mcnuggets|mcfritas|hamburg|lanche|comida|restaurante|pizza|sushi|acai|delivery|almoco|jantar|frango|batata|nuggets)\b/.test(text)) return "food";
    if (/pampers|fralda/.test(text)) return "baby";
    if (/cerave/.test(text)) return "pharmacy";
    if (/lego|brinquedo/.test(text)) return "toys";
    if (/\b(racao|gato|cachorro|pet|coleira|areia sanitaria)\b/.test(text)) return "pets";
    if (/\b(perfume|maquiagem|cosmetico|skincare|beleza|malbec|sephora|shampoo|hidratante|creme facial)\b/.test(text)) return "beauty";
    if (/\b(farmacia|remedio|medicamento|protetor solar|vitamina|analgesico)\b/.test(text)) return "pharmacy";
    if (/\b(livro|livraria|kindle|romance|manga|mangá)\b/.test(text)) return "books";
    if (/\b(bebe|bebê|fralda|carrinho de bebe|berco|berço|mamadeira|chupeta)\b/.test(text)) return "baby";
    if (/\b(esporte|corrida|bicicleta|bola|academia|halter|tenis de corrida|suplemento)\b/.test(text)) return "sports";
    if (/\b(pneu|autopeca|autopeça|peca automotiva|peça automotiva|carro|capacete|oleo motor)\b/.test(text)) return "automotive";
    if (/\b(camiseta|camisa|roupa|vestido|moda|tenis|sapato|calca|shein|blusa|jaqueta|moletom)\b/.test(text)) return "fashion";
    if (/\b(supermercado|mercado|leite|arroz|feijao|hortifruti|bebida|limpeza|cafe|cereal|acucar|oleo de cozinha)\b/.test(text)) return "grocery";
    if (/\b(iphone|ipad|macbook|celular|smartphone|computador|notebook|laptop|console|playstation|xbox|tablet|tv|televisao|hardware|fone|monitor|teclado|mouse|placa de video|processador|impressora|roteador)\b/.test(text)) return "technology";
    if (/\b(casa|air fryer|cozinha|cama|colchao|organizador|moveis|decoracao|ferramenta|jardim|geladeira|refrigerador|fogao|microondas|ar condicionado|ventilador|lampada)\b/.test(text)) return "home";
    return "general";
  }

  function storeSearches(query, requestedCategory = "") {
    const place = placeLabel();
    const shoppingQuery = [query, place].filter(Boolean).join(" ");
    const slug = normalize(query).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const category = categoryFor(query, requestedCategory);

    if (category === "food") {
      const mapUrl = new URL("https://www.google.com/maps/search/");
      mapUrl.searchParams.set("api", "1");
      mapUrl.searchParams.set("query", [query, "restaurante", place].filter(Boolean).join(" "));
      if (currentLocation.coords) {
        mapUrl.searchParams.set("center", `${currentLocation.coords.latitude},${currentLocation.coords.longitude}`);
        mapUrl.searchParams.set("zoom", "14");
      }
      return [
        { name: "iFood", detail: "Busca de pratos e lojas; informe seu endereço no iFood.", url: withQuery("https://www.ifood.com.br/busca", "q", query) },
        { name: "Rappi", detail: "Busca web restrita a páginas e lojas da Rappi.", url: siteSearch("rappi.com.br", query, place) },
        { name: "99Food", detail: "Busca web de ofertas e restaurantes; confirme no app.", url: `https://www.google.com/search?q=${encodeURIComponent(`${query} 99Food ${place}`.trim())}` },
        { name: "Keeta", detail: "Busca web de ofertas e restaurantes; confirme no app.", url: `https://www.google.com/search?q=${encodeURIComponent(`${query} Keeta ${place}`.trim())}` },
        { name: "Restaurantes próximos", detail: currentLocation.coords ? "Mapa centrado na localização autorizada." : place ? `Resultados em ${place}.` : "Informe um CEP para refinar a região.", url: mapUrl.toString() },
      ];
    }

    const providers = [
      { name: "Google Shopping", detail: "Busca ofertas anunciadas em várias lojas.", url: `https://www.google.com/search?tbm=shop&hl=pt-BR&gl=BR&q=${encodeURIComponent(shoppingQuery)}` },
      { name: "Mercado Livre", detail: "Busca atual de anúncios no marketplace.", url: `https://lista.mercadolivre.com.br/${slug}` },
      { name: "Amazon Brasil", detail: "Busca atual no catálogo da Amazon.", url: withQuery("https://www.amazon.com.br/s", "k", query) },
      { name: "Shopee", detail: "Busca atual no catálogo da Shopee.", url: withQuery("https://shopee.com.br/search", "keyword", query) },
      { name: "Magazine Luiza", detail: "Busca atual no catálogo da Magalu.", url: `https://www.magazineluiza.com.br/busca/${encodeURIComponent(query)}/` },
      { name: "Temu", detail: "Busca atual no catálogo da Temu.", url: withQuery("https://www.temu.com/search_result.html", "search_key", query) },
      { name: "AliExpress", detail: "Busca atual no catálogo do AliExpress.", url: `https://pt.aliexpress.com/w/wholesale-${slug}.html` },
      { name: "Casas Bahia", detail: "Busca web restrita a páginas da Casas Bahia.", url: siteSearch("casasbahia.com.br", query) },
      { name: "OLX", detail: "Busca atual de produtos usados e anúncios locais.", url: withQuery("https://www.olx.com.br/brasil", "q", query) },
    ];

    const categoryProviders = {
      technology: [
        { name: "KaBuM!", detail: "Busca atual no catálogo de tecnologia e games.", url: `https://www.kabum.com.br/busca/${encodeURIComponent(query)}` },
        { name: "Pichau", detail: "Busca web restrita a páginas da Pichau.", url: siteSearch("pichau.com.br", query) },
        { name: "Fast Shop", detail: "Busca web restrita a páginas da Fast Shop.", url: siteSearch("fastshop.com.br", query) },
      ],
      fashion: [
        { name: "SHEIN", detail: "Busca atual no catálogo da SHEIN.", url: `https://br.shein.com/pdsearch/${encodeURIComponent(query)}/` },
        { name: "Lojas Renner", detail: "Busca web restrita a páginas da Renner.", url: siteSearch("lojasrenner.com.br", query) },
        { name: "Riachuelo", detail: "Busca web restrita a páginas da Riachuelo.", url: siteSearch("riachuelo.com.br", query) },
        { name: "C&A", detail: "Busca web restrita a páginas da C&A.", url: siteSearch("cea.com.br", query) },
        { name: "Netshoes", detail: "Busca web restrita a páginas da Netshoes.", url: siteSearch("netshoes.com.br", query) },
      ],
      beauty: [
        { name: "O Boticário", detail: "Busca web restrita a páginas de O Boticário.", url: siteSearch("boticario.com.br", query) },
        { name: "Sephora", detail: "Busca web restrita a páginas da Sephora Brasil.", url: siteSearch("sephora.com.br", query) },
        { name: "Beleza na Web", detail: "Busca web restrita a páginas da Beleza na Web.", url: siteSearch("belezanaweb.com.br", query) },
      ],
      home: [
        { name: "Leroy Merlin", detail: "Busca web restrita a páginas da Leroy Merlin.", url: siteSearch("leroymerlin.com.br", query) },
        { name: "MadeiraMadeira", detail: "Busca web restrita a páginas da MadeiraMadeira.", url: siteSearch("madeiramadeira.com.br", query) },
        { name: "Carrefour", detail: "Busca web restrita a páginas do Carrefour.", url: siteSearch("carrefour.com.br", query) },
      ],
      pets: [
        { name: "Petz", detail: "Busca web restrita a páginas da Petz.", url: siteSearch("petz.com.br", query) },
        { name: "Cobasi", detail: "Busca web restrita a páginas da Cobasi.", url: siteSearch("cobasi.com.br", query) },
        { name: "Petlove", detail: "Busca web restrita a páginas da Petlove.", url: siteSearch("petlove.com.br", query) },
      ],
      grocery: [
        { name: "Carrefour", detail: "Busca web restrita a páginas do Carrefour.", url: siteSearch("carrefour.com.br", query) },
        { name: "Pão de Açúcar", detail: "Busca web restrita a páginas do Pão de Açúcar.", url: siteSearch("paodeacucar.com", query) },
        { name: "iFood Mercado", detail: "Busca de mercados; informe seu endereço no iFood.", url: withQuery("https://www.ifood.com.br/busca", "q", query) },
      ],
      pharmacy: [
        { name: "Drogasil", detail: "Busca web restrita a páginas da Drogasil.", url: siteSearch("drogasil.com.br", query) },
        { name: "Drogaria São Paulo", detail: "Busca web restrita a páginas da Drogaria São Paulo.", url: siteSearch("drogariasaopaulo.com.br", query) },
        { name: "Pague Menos", detail: "Busca web restrita a páginas da Pague Menos.", url: siteSearch("paguemenos.com.br", query) },
        { name: "Panvel", detail: "Busca web restrita a páginas da Panvel.", url: siteSearch("panvel.com", query) },
      ],
      books: [
        { name: "Estante Virtual", detail: "Busca web restrita a livros na Estante Virtual.", url: siteSearch("estantevirtual.com.br", query) },
        { name: "Livrarias Curitiba", detail: "Busca web restrita a páginas das Livrarias Curitiba.", url: siteSearch("livrariascuritiba.com.br", query) },
        { name: "Livraria Leitura", detail: "Busca web restrita a páginas da Livraria Leitura.", url: siteSearch("leitura.com.br", query) },
      ],
      baby: [
        { name: "Alô Bebê", detail: "Busca web restrita a páginas da Alô Bebê.", url: siteSearch("alobebe.com.br", query) },
        { name: "Ri Happy", detail: "Busca web restrita a páginas da Ri Happy.", url: siteSearch("rihappy.com.br", query) },
        { name: "PBKIDS", detail: "Busca web restrita a páginas da PBKIDS.", url: siteSearch("pbkids.com.br", query) },
      ],
      sports: [
        { name: "Netshoes", detail: "Busca web restrita a páginas da Netshoes.", url: siteSearch("netshoes.com.br", query) },
        { name: "Centauro", detail: "Busca web restrita a páginas da Centauro.", url: siteSearch("centauro.com.br", query) },
        { name: "Decathlon", detail: "Busca web restrita a páginas da Decathlon Brasil.", url: siteSearch("decathlon.com.br", query) },
      ],
      automotive: [
        { name: "Connect Parts", detail: "Busca web restrita a páginas da Connect Parts.", url: siteSearch("connectparts.com.br", query) },
        { name: "AutoZ", detail: "Busca web restrita a páginas da AutoZ.", url: siteSearch("autoz.com.br", query) },
        { name: "PneuStore", detail: "Busca web restrita a páginas da PneuStore.", url: siteSearch("pneustore.com.br", query) },
      ],
    };

    return [...providers, ...(categoryProviders[category] || [])];
  }

  function renderSnackStoreLinks() {
    document.querySelectorAll("[data-food-stores]").forEach((container) => {
      const title = container.closest(".snack-card")?.querySelector("h4")?.textContent?.trim();
      if (!title) return;
      container.replaceChildren();
      storeSearches(title, "food")
        .filter((provider) => provider.name !== "Restaurantes próximos")
        .forEach((provider) => {
          const link = document.createElement("a");
          link.className = "snack-store-link";
          link.href = provider.url;
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          link.textContent = provider.name;
          link.setAttribute("aria-label", `Buscar ${title} em ${provider.name}`);
          container.append(link);
        });
    });
  }

  function showComparisons(items) {
    const groups = new Map();
    for (const item of items) {
      if (!item.gtin) continue;
      if (!groups.has(item.gtin)) groups.set(item.gtin, new Map());
      const stores = groups.get(item.gtin);
      if (!stores.has(item.source) || item.price < stores.get(item.source).price) stores.set(item.source, item);
    }
    const money = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
    for (const [code, stores] of groups) {
      if (stores.size < 2) continue;
      const offers = [...stores.values()].sort((a, b) => a.price - b.price);
      const card = document.createElement("article");
      card.className = "retail-result-card";
      const title = document.createElement("h4");
      title.textContent = offers[0].title;
      const summary = document.createElement("p");
      summary.textContent = "Mesmo código de barras " + code + " · diferença de " + money.format(offers[offers.length - 1].price - offers[0].price) + " antes do frete";
      card.append(title, summary);
      for (const offer of offers) card.append(createCardOffer(offer));
      liveProductGrid.append(card);
    }
  }

  function productCard(item) {
    const card = document.createElement("article");
    card.className = "live-product-card";

    const placeholder = document.createElement("span");
    placeholder.className = "live-product-placeholder";
    placeholder.setAttribute("aria-hidden", "true");
    placeholder.textContent = item.source.slice(0, 2).toUpperCase();
    card.append(placeholder);

    const info = document.createElement("div");
    info.className = "live-product-info";
    const title = document.createElement("h4");
    title.textContent = item.title;
    const price = document.createElement("p");
    price.className = "live-product-price";
    try {
      price.textContent = new Intl.NumberFormat("pt-BR", {
        style: "currency",
        currency: item.currency || "BRL",
      }).format(item.price);
    } catch {
      price.textContent = "Confira o preço";
    }
    if (item.promotion && Number(item.originalPrice) > Number(item.price)) {
      const original = document.createElement("s");
      original.className = "live-product-original-price";
      original.textContent = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(item.originalPrice);
      const badge = document.createElement("small");
      badge.className = "live-product-promotion";
      badge.textContent = "Promoção ativa";
      price.append(" ", original, " ", badge);
    }
    const meta = document.createElement("p");
    meta.className = "live-product-meta";
    const details = [
      item.source,
      item.seller && item.seller !== item.source ? item.seller : "",
      item.store ? `Loja oficial ${item.store}` : "",
      item.condition === "new" ? "Novo" : item.condition === "used" ? "Usado" : "",
      item.shipping ? `Frete ${new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(item.shipping.cost)}` : "",
      item.shipping?.method || "",
      item.freeShipping && item.shipping ? "Frete grátis" : "",
    ]
      .filter(Boolean);
    meta.textContent = details.join(" · ") || item.source;
    const total = document.createElement("p");
    total.className = "live-product-total";
    total.textContent = item.deliveredTotal !== null && Number.isFinite(Number(item.deliveredTotal))
      ? `Total entregue: ${new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(item.deliveredTotal)}`
      : item.source !== "Mercado Livre" ? "Frete não cotado" : item.destinationCep
        ? "Total indisponível: a API não cotou o frete para este CEP"
        : "Total entregue: informe um CEP para cotar o frete";
    info.append(title, price, meta, total);

    const link = document.createElement("a");
    link.href = item.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "Ver oferta na loja ↗";
    card.append(info, link);
    return card;
  }

  async function loadLiveCatalog(query, category) {
    liveSearchVersion += 1;
    const requestVersion = liveSearchVersion;
    liveSearchController?.abort();
    liveProductGrid.replaceChildren();

    const words = normalize(query).match(/[a-z0-9]+/g) || [];
    const saved = [...document.querySelectorAll("article[data-searchable] .saved-prices")].filter((panel) => {
      const card = panel.closest("article");
      const name = card.querySelector("h3, h4").textContent;
      const searchable = normalize([name, card.dataset.searchable, panel.textContent].join(" "));
      return words.length && words.every(word => searchable.includes(word));
    });
    saved.forEach(panel => liveProductGrid.append(panel.cloneNode(true)));
    if (location.protocol === "file:" || (category === "food" && saved.length)) {
      liveCatalog.hidden = false;
      liveCatalogStatus.textContent = saved.length
        ? "Preços salvos na pesquisa de 11/12/2026."
        : "Nenhum preço salvo para esta busca. Consulte os produtos e lanches da página.";
      return;
    }

    if (category === "food") {
      liveCatalog.hidden = false;
      liveCatalogStatus.textContent = "Preço e frete de delivery variam por restaurante e endereço. Falta uma integração oficial de delivery para exibir cotações reais aqui.";
      return;
    }

    liveCatalog.hidden = false;
    liveCatalogStatus.textContent = "Consultando preço e estoque nas lojas…";
    const controller = new AbortController();
    liveSearchController = controller;

    try {
      const response = await fetch("/api/search", {
        method: "POST",
        headers: { Accept: "application/json", "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ q: query, category, cep: currentLocation.cep }),
        signal: controller.signal,
      });
      let payload = {};
      try {
        payload = await response.json();
      } catch {
        payload = {};
      }
      if (requestVersion !== liveSearchVersion) return;

      if (!response.ok) {
        liveCatalogStatus.textContent = saved.length ? "Preços salvos em 11/12/2026. A atualização está indisponível." : "Não foi possível consultar as lojas agora.";
        return;
      }

      const items = Array.isArray(payload.items) ? payload.items : [];
      if (items.length === 0) {
        liveCatalogStatus.textContent = saved.length ? "A consulta ao vivo não trouxe ofertas. Veja os preços salvos abaixo." : "Nenhuma oferta disponível nas lojas que responderam.";
        return;
      }

      showComparisons(items);
      items.slice(0, 36).forEach((item) => {
        item.destinationCep = payload.destinationCep;
        liveProductGrid.append(productCard(item));
      });
      const time = new Date(payload.fetchedAt);
      const timeLabel = Number.isNaN(time.getTime())
        ? "agora"
        : `às ${time.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`;
      const stores = new Set(items.map(item => item.source));
      liveCatalogStatus.textContent = `Ofertas de ${stores.size} loja(s) · consulta ${timeLabel}. Exibindo ${Math.min(items.length, 36)} de ${items.length} ofertas, por total cotado e depois por preço.${payload.unavailable?.length ? " Sem resposta: " + payload.unavailable.join(", ") + "." : ""}`;
    } catch (error) {
      if (error.name === "AbortError" || requestVersion !== liveSearchVersion) return;
      liveCatalogStatus.textContent = saved.length ? "Veja os preços salvos abaixo. A atualização está indisponível." : "Abra a versão com servidor para consultar preços ao vivo.";
    }
  }

  function createCardOfferPanel(card) {
    const panel = document.createElement("section");
    panel.className = "card-live-offers";
    panel.setAttribute("aria-label", "Ofertas reais de preço");

    const heading = document.createElement("div");
    heading.className = "card-live-offers-heading";
    const title = document.createElement("span");
    title.textContent = "Ofertas atuais";
    const source = document.createElement("small");
    source.textContent = "Preços por loja";
    heading.append(title, source);

    const status = document.createElement("p");
    status.className = "card-live-offers-status";
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    status.textContent = "Ofertas reais carregam quando o card entrar na tela.";

    const offers = document.createElement("div");
    offers.className = "card-live-offer-list";
    panel.append(heading, status, offers);
    card.querySelector(".product-card-body")?.append(panel);
    return { panel, status, offers };
  }

  function createCardOffer(item) {
    const link = document.createElement("a");
    link.className = "card-live-offer";
    link.href = item.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";

    const title = document.createElement("span");
    title.className = "card-live-offer-title";
    title.textContent = item.title;

    const price = document.createElement("strong");
    price.className = "card-live-offer-price";
    try {
      price.textContent = new Intl.NumberFormat("pt-BR", {
        style: "currency",
        currency: item.currency || "BRL",
      }).format(item.price);
    } catch {
      price.textContent = "Preço no anúncio";
    }

    const priceStack = document.createElement("span");
    priceStack.className = "card-live-offer-price-stack";
    priceStack.append(price);
    if (item.promotion && Number(item.originalPrice) > Number(item.price)) {
      const promotion = document.createElement("small");
      promotion.className = "card-live-offer-promotion";
      promotion.textContent = `Promoção · era ${new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(item.originalPrice)}`;
      priceStack.append(promotion);
    }

    const store = document.createElement("small");
    store.className = "card-live-offer-store";
    store.textContent = [item.source, item.store || item.seller].filter((name, i, all) => name && all.indexOf(name) === i).join(" · ");
    const delivery = document.createElement("small");
    delivery.className = "card-live-offer-delivery";
    if (item.deliveredTotal !== null && Number.isFinite(Number(item.deliveredTotal))) {
      const shipping = Number(item.shipping?.cost || 0);
      delivery.textContent = `Frete ${shipping === 0 ? "grátis" : new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(shipping)} · total ${new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(item.deliveredTotal)}`;
    } else if (item.source !== "Mercado Livre") {
      delivery.textContent = "Frete não cotado";
    } else if (currentLocation.cep) {
      delivery.textContent = "Frete não cotado para este CEP";
    } else {
      delivery.textContent = "Informe um CEP para ver o frete e o total";
    }
    link.append(title, priceStack, store, delivery);
    return link;
  }

  async function loadCardOffers(card) {
    const panel = card.querySelector(".card-live-offers");
    const status = panel?.querySelector(".card-live-offers-status");
    const offers = panel?.querySelector(".card-live-offer-list");
    const query = card.querySelector("h3")?.textContent.replace(/ · /g, " ").trim().slice(0, 100);
    if (!status || !offers || !query) return;
    const requestCep = currentLocation.cep;

    status.textContent = "Buscando preços atuais no catálogo autorizado…";
    try {
      const response = await fetch("/api/search", {
        method: "POST",
        headers: { Accept: "application/json", "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ q: query, cep: requestCep, category: categoryFor(query + " " + card.dataset.searchable) }),
      });
      const payload = await response.json().catch(() => ({}));
      if (requestCep !== currentLocation.cep) {
        card.dataset.offerQueued = "false";
        queueCardOffers(card);
        return;
      }
      if (!response.ok) {
        status.textContent = "Não foi possível consultar as lojas agora.";
        card.dataset.offerLoaded = "true";
        return;
      }

      const results = Array.isArray(payload.items)
        ? payload.items.filter((item) => item.url && Number.isFinite(Number(item.price)) && Number(item.price) >= 0)
        : [];
      if (!results.length) {
        status.textContent = "Nenhuma oferta ativa encontrada para este item.";
        card.dataset.offerLoaded = "true";
        return;
      }

      const byStore = results.filter((item, i) => results.findIndex(other => other.source === item.source) === i).slice(0, 3);
      offers.replaceChildren(...byStore.map(createCardOffer));
      const fetchedAt = new Date(payload.fetchedAt);
      const time = Number.isNaN(fetchedAt.getTime())
        ? "agora"
        : fetchedAt.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
      status.textContent = `Ofertas relacionadas em ${byStore.length} loja(s) · consultado às ${time}. Confira a variação de cada item.`;
      card.dataset.offerLoaded = "true";
    } catch {
      status.textContent = "A consulta ao vivo precisa do servidor do Comparaê.";
      card.dataset.offerLoaded = "true";
    }
  }

  function queueCardOffers(card) {
    if (card.dataset.offerQueued === "true") return;
    card.dataset.offerQueued = "true";
    cardOfferQueue.push(card);
    if (cardOfferQueueRunning) return;

    cardOfferQueueRunning = true;
    (async () => {
      while (cardOfferQueue.length) {
        await loadCardOffers(cardOfferQueue.shift());
        if (cardOfferQueue.length) await new Promise((resolve) => window.setTimeout(resolve, 250));
      }
      cardOfferQueueRunning = false;
    })();
  }

  function createFoodPricePanel(card) {
    const body = card.querySelector(".snack-card-body");
    if (!body || body.querySelector(".food-live-price-status")) return;
    body.querySelector(".snack-price-status")?.remove();
    const panel = document.createElement("section");
    panel.className = "food-live-price-panel";
    panel.setAttribute("aria-label", "Disponibilidade de preços e frete de delivery");
    const heading = document.createElement("strong");
    heading.textContent = "Preço e entrega";
    const status = document.createElement("p");
    status.className = "food-live-price-status";
    status.textContent = "As cotações reais dependem do restaurante e do endereço. Falta conectar uma API oficial de delivery para mostrar valores aqui.";
    panel.append(heading, status);
    body.append(panel);
  }

  function refreshLoadedCardOffers() {
    document.querySelectorAll(".product-card[data-offer-loaded='true']").forEach((card) => {
      card.dataset.offerLoaded = "false";
      card.dataset.offerQueued = "false";
      const status = card.querySelector(".card-live-offers-status");
      const offers = card.querySelector(".card-live-offer-list");
      if (status) status.textContent = "Atualizando preço e frete para a nova região…";
      offers?.replaceChildren();
      queueCardOffers(card);
    });
  }

  function renderSearch(rawQuery, options = {}) {
    const query = rawQuery.trim();
    if (!query) {
      searchStatus.textContent = "Digite o que deseja pesquisar.";
      searchInput.focus();
      return;
    }

    activeSearchQuery = query;
    activeSearchCategory = categoryFor(query, options.category);
    const providers = storeSearches(query, options.category);
    resultsGrid.replaceChildren();
    providers.forEach((provider) => {
      const card = document.createElement("article");
      card.className = "retail-result-card";
      const heading = document.createElement("h3");
      heading.textContent = provider.name;
      const detail = document.createElement("p");
      detail.textContent = provider.detail;
      const link = document.createElement("a");
      link.href = provider.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "Abrir resultados ↗";
      card.append(heading, detail, link);
      resultsGrid.append(card);
    });

    resultsTitle.textContent = `Resultados para “${query}”`;
    const place = placeLabel();
    const regionNote = currentLocation.cep
      ? `CEP ${currentLocation.cep.slice(0, 5)}-${currentLocation.cep.slice(5)}${place ? ` · ${place}` : ""}.`
      : currentLocation.coords
        ? "Localização autorizada para buscas próximas; use um CEP para calcular frete de produtos."
        : "Informe um CEP para calcular frete de produtos.";
    const sourceNote = activeSearchCategory === "food"
      ? "Os preços dos cardápios indicam a unidade pesquisada. A entrega depende do endereço."
      : "Compare os preços abaixo. Produtos com o mesmo código de barras aparecem juntos.";
    resultsContext.textContent = `${regionNote} ${sourceNote}`;
    resultsPanel.hidden = false;
    searchStatus.textContent = "Confira os preços na comparação abaixo.";
    loadLiveCatalog(query, activeSearchCategory);

    if (options.scroll !== false) {
      resultsPanel.scrollIntoView({ behavior: reducedMotion.matches ? "auto" : "smooth", block: "start" });
    }
  }

  searchButton.addEventListener("click", () => renderSearch(searchInput.value));
  searchInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") renderSearch(searchInput.value);
  });

  document.querySelectorAll("[data-search]").forEach((button) => {
    button.addEventListener("click", () => {
      searchInput.value = button.dataset.search;
      renderSearch(searchInput.value);
    });
  });

  document.querySelectorAll("[data-select-comparison]").forEach((button) => {
    button.textContent = "Pesquisar este lanche ↗";
    button.addEventListener("click", () => {
      const title = button.closest(".snack-card")?.querySelector("h4")?.textContent || "lanche";
      searchInput.value = title;
      renderSearch(title, { category: "food" });
      button.textContent = "Pesquisar este lanche ↗";
    });
  });

  document.querySelectorAll(".product-card").forEach((card) => {
    const title = card.querySelector("h3")?.textContent?.trim();
    const body = card.querySelector(".product-card-body");
    if (!title || !body) return;
    if (location.protocol !== "file:") createCardOfferPanel(card);
    const button = document.createElement("button");
    button.className = "product-search-button";
    button.type = "button";
    button.textContent = "Ver mais ofertas";
    button.addEventListener("click", () => {
      searchInput.value = title;
      const category = categoryFor(card.dataset.searchable || title);
      queueCardOffers(card);
      renderSearch(title, { category });
    });
    body.append(button);
  });

  const productCards = document.querySelectorAll(".product-card");
  if ("IntersectionObserver" in window) {
    const offerObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        offerObserver.unobserve(entry.target);
        queueCardOffers(entry.target);
      });
    }, { rootMargin: "180px 0px" });
    productCards.forEach((card) => offerObserver.observe(card));
  } else {
    productCards.forEach((card) => queueCardOffers(card));
  }

  document.querySelectorAll(".snack-card").forEach(card => {
    if (!card.querySelector(".saved-prices")) createFoodPricePanel(card);
  });

  renderSnackStoreLinks();

  locationButton.addEventListener("click", () => {
    locationDialog.showModal();
    cepInput.focus();
  });

  geoButton.addEventListener("click", () => {
    if (!navigator.geolocation) {
      locationStatus.textContent = "Este navegador não disponibiliza localização. Você ainda pode consultar um CEP.";
      return;
    }

    geoButton.disabled = true;
    locationStatus.textContent = "Aguardando autorização do navegador…";
    navigator.geolocation.getCurrentPosition((position) => {
      currentLocation.cep = "";
      currentLocation.city = "";
      currentLocation.state = "";
      currentLocation.district = "";
      currentLocation.coords = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      };
      renderSnackStoreLinks();
      locationPostalCode.textContent = "localização atual";
      locationSummary.textContent = "Localização autorizada";
      locationStatus.textContent = "Guardada apenas nesta visita. As coordenadas só vão ao Google Maps se você abrir a busca de restaurantes.";
      geoButton.disabled = false;
      window.setTimeout(() => locationDialog.close(), 800);
      if (!resultsPanel.hidden) renderSearch(searchInput.value, { scroll: false });
      refreshLoadedCardOffers();
    }, (error) => {
      geoButton.disabled = false;
      locationStatus.textContent = error.code === error.PERMISSION_DENIED
        ? "A permissão foi negada. Você pode informar o CEP manualmente."
        : "Não foi possível obter a localização agora. Tente novamente ou informe um CEP.";
    }, { enableHighAccuracy: false, timeout: 12000, maximumAge: 300000 });
  });

  cepInput.addEventListener("input", () => {
    const digits = cepInput.value.replace(/\D/g, "").slice(0, 8);
    cepInput.value = digits.length > 5 ? `${digits.slice(0, 5)}-${digits.slice(5)}` : digits;
  });

  cepForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const cep = cepInput.value.replace(/\D/g, "");
    if (!/^\d{8}$/.test(cep)) {
      locationStatus.textContent = "Digite um CEP com 8 números.";
      cepInput.focus();
      return;
    }

    locationStatus.textContent = "Consultando o CEP…";
    const submit = cepForm.querySelector("button[type='submit']");
    submit.disabled = true;
    try {
      const response = await fetch(`https://viacep.com.br/ws/${cep}/json/`, {
        headers: { Accept: "application/json" },
        credentials: "omit",
      });
      if (!response.ok) throw new Error("CEP indisponível");
      const address = await response.json();
      if (address.erro) throw new Error("CEP não encontrado");

      currentLocation.cep = cep;
      currentLocation.city = address.localidade || "";
      currentLocation.state = address.uf || "";
      currentLocation.district = address.bairro || "";
      currentLocation.coords = null;
      renderSnackStoreLinks();
      locationPostalCode.textContent = `CEP ${cep.slice(0, 5)}-${cep.slice(5)}`;
      locationSummary.textContent = placeLabel() || "Localidade definida";
      locationStatus.textContent = `Localidade definida: ${placeLabel()}. O CEP fica apenas nesta visita.`;
      window.setTimeout(() => locationDialog.close(), 500);
      if (!resultsPanel.hidden) renderSearch(searchInput.value, { scroll: false });
      refreshLoadedCardOffers();
    } catch (error) {
      locationStatus.textContent = error.message === "CEP não encontrado"
        ? "Não encontrei esse CEP. Confira os números e tente novamente."
        : "Não foi possível consultar o CEP agora. Tente novamente.";
    } finally {
      submit.disabled = false;
    }
  });

  const initialQuery = new URLSearchParams(location.hash.slice(1)).get("buscar");
  if (initialQuery) {
    searchInput.value = initialQuery.slice(0, 100);
    renderSearch(searchInput.value);
  }

  // Remove legacy prototype figures so no fictitious totals remain visible or exposed to assistive technology.
  document.querySelectorAll(".offer-table, .snack-total, .snack-lowest-note, .store-price, .sample-label, .filter-line").forEach((node) => node.remove());
})();
