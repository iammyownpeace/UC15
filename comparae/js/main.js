(() => {
  const searchInput = document.querySelector("#search-query");
  const searchButton = document.querySelector("#search-submit");
  const searchStatus = document.querySelector("#search-status");
  const searchSuggestions = document.querySelectorAll("[data-search]");
  const menuToggle = document.querySelector(".menu-toggle");
  const mainNav = document.querySelector("#main-nav");
  const locationDialog = document.querySelector("#location-dialog");
  const locationButton = document.querySelector("[data-open-location]");
  const comparisonPanel = document.querySelector(".comparison-panel");
  const comparisonButtons = document.querySelectorAll("[data-select-comparison]");

  const comparisonItems = {
    bigmac: {
      title: "Combo Big Mac",
      description: "Big Mac 160 g + batata 100 g + refrigerante 500 ml",
      note: "McDonald’s · mesmo restaurante, porção e complementos nos três apps.",
      image: "assets/comparison/big-mac-frame.jpg",
      alt: "Foto oficial do sanduíche Big Mac",
      source: "https://www.mcdonalds.com.br/cardapio/sanduiches-de-carne-bovina/big-mac",
      offers: {
        "99": { product: 3290, delivery: 499, fees: 101, discount: 800, coupon: "ALMOCO8", time: "35–45 min" },
        keeta: { product: 3190, delivery: 399, fees: 99, discount: 300, coupon: "KEETA3", time: "30–40 min" },
        ifood: { product: 2990, delivery: 799, fees: 199, discount: 400, coupon: "COMBO4", time: "30–45 min" },
      },
    },
    mcchicken: {
      title: "McChicken",
      description: "Sanduíche de frango · mesmo item nos três apps",
      note: "McDonald’s · exemplo ilustrativo, sem consulta aos aplicativos.",
      image: "assets/comparison/mcchicken-frame.jpg",
      alt: "McChicken, sanduíche de frango do McDonald’s",
      source: "https://www.mcdonalds.com.br/cardapio/sanduiches-de-frango/mcchicken",
      offers: {
        "99": { product: 2490, delivery: 499, fees: 101, discount: 400, coupon: "LANCHE4", time: "35–45 min" },
        keeta: { product: 2590, delivery: 399, fees: 99, discount: 200, coupon: "KEETA2", time: "30–40 min" },
        ifood: { product: 2790, delivery: 599, fees: 199, discount: 300, coupon: "IFOOD3", time: "30–45 min" },
      },
    },
    quarterao: {
      title: "Quarterão com Queijo",
      description: "Sanduíche de carne bovina · mesmo item nos três apps",
      note: "McDonald’s · exemplo ilustrativo, sem consulta aos aplicativos.",
      image: "assets/comparison/quarterao-frame.jpg",
      alt: "Quarterão com Queijo do McDonald’s",
      source: "https://www.mcdonalds.com.br/cardapio/sanduiches-de-carne-bovina/quarterao-com-queijo",
      offers: {
        "99": { product: 3490, delivery: 499, fees: 101, discount: 300, coupon: "LANCHE3", time: "35–45 min" },
        keeta: { product: 3390, delivery: 399, fees: 99, discount: 300, coupon: "KEETA3", time: "30–40 min" },
        ifood: { product: 3490, delivery: 599, fees: 199, discount: 200, coupon: "IFOOD2", time: "30–45 min" },
      },
    },
    "duplo-cheddar": {
      title: "Duplo Cheddar McMelt",
      description: "Sanduíche de carne bovina · mesmo item nos três apps",
      note: "McDonald’s · exemplo ilustrativo, sem consulta aos aplicativos.",
      image: "assets/comparison/duplo-cheddar-mcmelt-frame.jpg",
      alt: "Duplo Cheddar McMelt do McDonald’s",
      source: "https://www.mcdonalds.com.br/cardapio/sanduiches-de-carne-bovina/duplo-cheddar-mcmelt",
      offers: {
        "99": { product: 3690, delivery: 499, fees: 101, discount: 300, coupon: "LANCHE3", time: "35–45 min" },
        keeta: { product: 3890, delivery: 399, fees: 99, discount: 200, coupon: "KEETA2", time: "30–40 min" },
        ifood: { product: 3390, delivery: 599, fees: 199, discount: 300, coupon: "IFOOD3", time: "30–45 min" },
      },
    },
    mccrispy: {
      title: "McCrispy Chicken Deluxe",
      description: "Sanduíche de frango · mesmo item nos três apps",
      note: "McDonald’s · exemplo ilustrativo, sem consulta aos aplicativos.",
      image: "assets/comparison/mccrispy-frame.jpg",
      alt: "McCrispy Chicken Deluxe do McDonald’s",
      source: "https://www.mcdonalds.com.br/cardapio/sanduiches-de-frango/mccrispy-chicken-deluxe",
      offers: {
        "99": { product: 3090, delivery: 499, fees: 101, discount: 200, coupon: "LANCHE2", time: "35–45 min" },
        keeta: { product: 2990, delivery: 399, fees: 99, discount: 200, coupon: "KEETA2", time: "30–40 min" },
        ifood: { product: 3090, delivery: 599, fees: 199, discount: 200, coupon: "IFOOD2", time: "30–45 min" },
      },
    },
    mcnuggets: {
      title: "Chicken McNuggets · 10 un.",
      description: "Porção com 10 unidades · mesmo item nos três apps",
      note: "McDonald’s · exemplo ilustrativo, sem consulta aos aplicativos.",
      image: "assets/comparison/mcnuggets-frame.jpg",
      alt: "Porção de Chicken McNuggets do McDonald’s",
      source: "https://www.mcdonalds.com.br/cardapio/acompanhamentos/chicken-mcnuggets-10-unidades",
      offers: {
        "99": { product: 2190, delivery: 499, fees: 101, discount: 100, coupon: "LANCHE1", time: "35–45 min" },
        keeta: { product: 2190, delivery: 399, fees: 99, discount: 200, coupon: "KEETA2", time: "30–40 min" },
        ifood: { product: 2390, delivery: 599, fees: 199, discount: 0, coupon: "SEM CUPOM", time: "30–45 min" },
      },
    },
    mcfritas: {
      title: "McFritas Grande",
      description: "Porção grande · mesmo item nos três apps",
      note: "McDonald’s · exemplo ilustrativo, sem consulta aos aplicativos.",
      image: "assets/comparison/mcfritas-frame.jpg",
      alt: "Porção de McFritas Grande do McDonald’s",
      source: "https://www.mcdonalds.com.br/cardapio/acompanhamentos/mcfritas-grande",
      offers: {
        "99": { product: 1390, delivery: 499, fees: 101, discount: 200, coupon: "LANCHE2", time: "35–45 min" },
        keeta: { product: 1290, delivery: 399, fees: 99, discount: 0, coupon: "SEM CUPOM", time: "30–40 min" },
        ifood: { product: 1290, delivery: 599, fees: 199, discount: 200, coupon: "IFOOD2", time: "30–45 min" },
      },
    },
  };

  const formatBRL = (cents) => new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(cents / 100);

  function updateComparison(itemKey) {
    const item = comparisonItems[itemKey];
    if (!item || !comparisonPanel) return;

    const mealImage = comparisonPanel.querySelector("[data-meal-image]");
    mealImage.src = item.image;
    mealImage.alt = item.alt;
    const liquidMealImage = comparisonPanel.querySelector(".meal-photo-frame .liquid-reveal-photo");
    if (liquidMealImage) liquidMealImage.src = item.image;
    comparisonPanel.querySelector(".meal-photo-frame").dataset.mealKey = itemKey;
    comparisonPanel.querySelector("[data-meal-title]").textContent = item.title;
    comparisonPanel.querySelector("[data-meal-description]").textContent = item.description;
    comparisonPanel.querySelector("[data-meal-note]").textContent = item.note;
    comparisonPanel.querySelector("[data-meal-table]").setAttribute("aria-label", `Comparação ilustrativa de ${item.title}`);
    comparisonPanel.querySelector("[data-meal-source-link]").href = item.source;

    const totals = Object.entries(item.offers).map(([app, offer]) => ({
      app,
      total: offer.product + offer.delivery + offer.fees - offer.discount,
    }));
    const lowestTotal = totals.reduce((lowest, offer) => offer.total < lowest.total ? offer : lowest);
    const lowestProduct = Object.entries(item.offers).reduce((lowest, [app, offer]) => {
      return offer.product < lowest.product ? { app, product: offer.product } : lowest;
    }, { app: "99", product: Number.POSITIVE_INFINITY });

    Object.entries(item.offers).forEach(([app, offer]) => {
      const row = comparisonPanel.querySelector(`[data-offer-row="${app}"]`);
      const total = offer.product + offer.delivery + offer.fees - offer.discount;
      row.querySelector('[data-offer-part="product"]').textContent = formatBRL(offer.product);
      row.querySelector('[data-offer-part="delivery"]').textContent = formatBRL(offer.delivery);
      row.querySelector('[data-offer-part="fees"]').textContent = formatBRL(offer.fees);
      row.querySelector("[data-offer-discount]").textContent = `− ${formatBRL(offer.discount)}`;
      row.querySelector("[data-offer-coupon]").textContent = `${offer.coupon} · fictício`;
      row.querySelector("[data-offer-time]").textContent = offer.time;
      row.querySelector("[data-offer-total]").textContent = formatBRL(total);
      row.querySelector("[data-offer-label]").textContent = app === lowestTotal.app ? "Menor total" : "Neste exemplo";
      row.classList.toggle("winner", app === lowestTotal.app);
    });

    const insight = itemKey === "bigmac"
      ? `O combo custa menos no ${lowestProduct.app === "ifood" ? "iFood" : lowestProduct.app === "keeta" ? "Keeta" : "99Food"}. Com entrega, taxas e cupom, o menor total deste exemplo fica no ${lowestTotal.app === "ifood" ? "iFood" : lowestTotal.app === "keeta" ? "Keeta" : "99Food"}: ${formatBRL(lowestTotal.total)}.`
      : `Com entrega, taxas e cupom, o menor total deste exemplo fica no ${lowestTotal.app === "ifood" ? "iFood" : lowestTotal.app === "keeta" ? "Keeta" : "99Food"}: ${formatBRL(lowestTotal.total)}.`;
    comparisonPanel.querySelector("[data-meal-insight]").textContent = insight;

    document.querySelectorAll("[data-comparison-option]").forEach((card) => {
      const cardItem = comparisonItems[card.dataset.comparisonOption];
      const cardTotals = Object.entries(cardItem.offers).map(([app, offer]) => ({
        app,
        total: offer.product + offer.delivery + offer.fees - offer.discount,
      }));
      const cardLowest = cardTotals.reduce((lowest, offer) => offer.total < lowest.total ? offer : lowest);
      card.querySelectorAll("[data-snack-total]").forEach((row) => {
        const offer = cardItem.offers[row.dataset.snackTotal];
        const total = offer.product + offer.delivery + offer.fees - offer.discount;
        row.querySelector("strong").textContent = formatBRL(total);
        row.classList.toggle("is-lowest", row.dataset.snackTotal === cardLowest.app);
      });
      card.querySelector(".snack-lowest-note").textContent = `Menor total neste exemplo · ${cardLowest.app === "ifood" ? "iFood" : cardLowest.app === "keeta" ? "Keeta" : "99Food"}`;
      const isSelected = card.dataset.comparisonOption === itemKey;
      card.classList.toggle("is-selected", isSelected);
      const button = card.querySelector("[data-select-comparison]");
      if (button) {
        button.setAttribute("aria-pressed", String(isSelected));
        button.firstChild.textContent = isSelected ? "Selecionado no comparador " : "Comparar este item ";
      }
    });
  }

  comparisonButtons.forEach((button) => {
    button.addEventListener("click", () => {
      updateComparison(button.dataset.selectComparison);
      comparisonPanel.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
        block: "center",
      });
    });
  });

  updateComparison("bigmac");

  const searchTerms = [
    { terms: ["comida", "big mac", "combo", "almoço", "lanche", "ifood", "99food", "keeta", "mcchicken", "mccrispy", "quarterão", "quarterao", "cheddar", "mcnuggets", "nuggets", "mcfritas", "fritas", "batata"], target: "#comida" },
    { terms: ["iphone", "celular", "smartphone", "console", "games", "videogame", "tablet", "notebook", "laptop", "tecnologia"], target: "#tecnologia" },
    { terms: ["roupa", "camiseta", "perfume", "casa", "lençol", "air fryer", "pet", "gato", "ração", "organizador"], target: "#casa" },
  ];

  function showSearchResult(rawQuery) {
    const query = rawQuery.trim().toLocaleLowerCase("pt-BR");
    if (!query) {
      searchStatus.textContent = "Digite um item ou escolha uma sugestão para ver os exemplos.";
      searchInput.focus();
      return;
    }

    const product = [...document.querySelectorAll("[data-searchable]")].find((element) => {
      const terms = element.dataset.searchable.toLocaleLowerCase("pt-BR");
      return terms.split(/\s+/).some((term) => term.startsWith(query) || query.startsWith(term));
    });

    let target = product;
    if (!target) {
      const group = searchTerms.find((entry) => entry.terms.some((term) => query.includes(term) || term.includes(query)));
      target = group ? document.querySelector(group.target) : document.querySelector("#categorias");
    }

    document.querySelectorAll(".search-match").forEach((element) => element.classList.remove("search-match"));
    const section = product?.closest("section");
    const destination = section || target;
    destination.classList.add("search-match");
    destination.scrollIntoView({ behavior: "smooth", block: "start" });
    window.setTimeout(() => destination.classList.remove("search-match"), 1700);

    if (product) {
      searchStatus.textContent = "Encontramos um exemplo relacionado. Os valores são fictícios e não vêm de uma consulta às lojas.";
    } else if (target.id === "categorias") {
      searchStatus.textContent = "Esta demonstração não tem esse item cadastrado. Veja as categorias com exemplos fixos.";
    } else {
      searchStatus.textContent = "Exibindo uma categoria demonstrativa. A busca não consulta lojas nem atualiza preços.";
    }
  }

  searchButton.addEventListener("click", () => showSearchResult(searchInput.value));
  searchInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      showSearchResult(searchInput.value);
    }
  });

  searchSuggestions.forEach((button) => {
    button.addEventListener("click", () => {
      searchInput.value = button.dataset.search;
      showSearchResult(searchInput.value);
    });
  });

  menuToggle.addEventListener("click", () => {
    const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
    menuToggle.setAttribute("aria-expanded", String(!isOpen));
    menuToggle.setAttribute("aria-label", isOpen ? "Abrir menu" : "Fechar menu");
    mainNav.classList.toggle("is-open", !isOpen);
  });

  mainNav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      menuToggle.setAttribute("aria-expanded", "false");
      menuToggle.setAttribute("aria-label", "Abrir menu");
      mainNav.classList.remove("is-open");
    });
  });

  locationButton.addEventListener("click", () => {
    if (typeof locationDialog.showModal === "function") {
      locationDialog.showModal();
    }
  });

  locationDialog.addEventListener("click", (event) => {
    if (event.target === locationDialog) locationDialog.close();
  });

  const liquidArts = document.querySelectorAll("[data-liquid-reveal]");
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  if (finePointer.matches && !reducedMotion.matches) {
    liquidArts.forEach((liquidArt) => {
      let revealLayer = liquidArt.querySelector(":scope > .liquid-reveal-layer");
      if (!revealLayer) {
        const sourceImage = liquidArt.querySelector(":scope > img");
        if (!sourceImage) return;

        revealLayer = document.createElement("span");
        revealLayer.className = "liquid-reveal-layer";
        revealLayer.setAttribute("aria-hidden", "true");

        const revealImage = sourceImage.cloneNode(false);
        revealImage.className = "liquid-reveal-photo";
        revealImage.alt = "";
        revealImage.removeAttribute("srcset");
        revealImage.removeAttribute("sizes");
        revealImage.loading = sourceImage.loading;
        revealImage.decoding = "async";
        revealImage.src = sourceImage.currentSrc || sourceImage.src;
        const sourceImageStyle = window.getComputedStyle(sourceImage);
        revealImage.style.objectFit = sourceImageStyle.objectFit;
        revealImage.style.objectPosition = sourceImageStyle.objectPosition;
        revealImage.style.padding = sourceImageStyle.padding;
        revealLayer.append(revealImage);

        const lens = document.createElement("span");
        lens.className = "liquid-lens";
        revealLayer.append(lens);
        liquidArt.append(revealLayer);
      }

      let frame = 0;
      let pointerEvent;

      liquidArt.addEventListener("pointermove", (event) => {
        if (event.pointerType === "touch") return;
        pointerEvent = event;
        liquidArt.classList.add("is-revealing");

        if (!frame) {
          frame = window.requestAnimationFrame(() => {
            const bounds = liquidArt.getBoundingClientRect();
            liquidArt.style.setProperty("--cursor-x", `${pointerEvent.clientX - bounds.left}px`);
            liquidArt.style.setProperty("--cursor-y", `${pointerEvent.clientY - bounds.top}px`);
            frame = 0;
          });
        }
      });

      liquidArt.addEventListener("pointerleave", () => {
        liquidArt.classList.remove("is-revealing");
        if (frame) window.cancelAnimationFrame(frame);
        frame = 0;
      });
    });
  }
})();
