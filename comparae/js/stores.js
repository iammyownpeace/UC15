export const normalize = (value) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("pt-BR");

export function categoryFor(query, requestedCategory = "") {
  if (requestedCategory) return requestedCategory;
  const text = normalize(query);
  if (/\b(burger king|subway|whopper|big king|chicken jr|teriyaki|italiano|frango defumado)\b/.test(text))
    return "food";
  if (
    /\b(big mac|mcchicken|quarterao|mcmelt|mccrispy|mcnuggets|mcfritas|hamburg|lanche|comida|restaurante|pizza|sushi|acai|delivery|almoco|jantar|frango|batata|nuggets)\b/.test(
      text,
    )
  )
    return "food";
  if (/pampers|fralda/.test(text)) return "baby";
  if (/cerave/.test(text)) return "pharmacy";
  if (/lego|brinquedo/.test(text)) return "toys";
  if (/\b(racao|gato|cachorro|pet|coleira|areia sanitaria)\b/.test(text)) return "pets";
  if (
    /\b(perfume|maquiagem|cosmetico|skincare|beleza|malbec|sephora|shampoo|hidratante|creme facial)\b/.test(
      text,
    )
  )
    return "beauty";
  if (/\b(farmacia|remedio|medicamento|protetor solar|vitamina|analgesico)\b/.test(text)) return "pharmacy";
  if (/\b(livro|livraria|kindle|romance|manga|mangá)\b/.test(text)) return "books";
  if (/\b(bebe|bebê|fralda|carrinho de bebe|berco|berço|mamadeira|chupeta)\b/.test(text)) return "baby";
  if (/\b(esporte|corrida|bicicleta|bola|academia|halter|tenis de corrida|suplemento)\b/.test(text))
    return "sports";
  if (/\b(pneu|autopeca|autopeça|peca automotiva|peça automotiva|carro|capacete|oleo motor)\b/.test(text))
    return "automotive";
  if (
    /\b(camiseta|camisa|roupas?|acessorios?|relogio|calcados?|vestido|moda|tenis|sapato|calca|shein|blusa|jaqueta|moletom)\b/.test(
      text,
    )
  )
    return "fashion";
  if (
    /\b(supermercado|mercado|leite|arroz|feijao|hortifruti|bebida|limpeza|cafe|cereal|acucar|oleo de cozinha)\b/.test(
      text,
    )
  )
    return "grocery";
  if (
    /\b(iphone|ipad|macbook|celular|smartphone|computador|notebook|laptop|console|playstation|xbox|tablet|tv|televisao|hardware|fone|monitor|teclado|mouse|placa de video|processador|impressora|roteador)\b/.test(
      text,
    )
  )
    return "technology";
  if (
    /\b(casa|air fryer|cozinha|cama|colchao|organizador|moveis|decoracao|ferramenta|jardim|geladeira|refrigerador|fogao|microondas|ar condicionado|ventilador|lampada)\b/.test(
      text,
    )
  )
    return "home";
  return "general";
}

export function providersFor(query, currentLocation, requestedCategory = "") {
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

  function storeSearches(query, requestedCategory = "") {
    const place = placeLabel();
    const shoppingQuery = [query, place].filter(Boolean).join(" ");
    const slug = normalize(query)
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const category = categoryFor(query, requestedCategory);

    if (category === "food") {
      const mapUrl = new URL("https://www.google.com/maps/search/");
      mapUrl.searchParams.set("api", "1");
      mapUrl.searchParams.set("query", [query, "restaurante", place].filter(Boolean).join(" "));
      if (currentLocation.coords) {
        mapUrl.searchParams.set(
          "center",
          `${currentLocation.coords.latitude},${currentLocation.coords.longitude}`,
        );
        mapUrl.searchParams.set("zoom", "14");
      }
      return [
        {
          name: "iFood",
          detail: "Busca de pratos e lojas; informe seu endereço no iFood.",
          url: withQuery("https://www.ifood.com.br/busca", "q", query),
        },
        {
          name: "Rappi",
          detail: "Busca web restrita a páginas e lojas da Rappi.",
          url: siteSearch("rappi.com.br", query, place),
        },
        {
          name: "99Food",
          detail: "Busca web de ofertas e restaurantes; confirme no app.",
          url: `https://www.google.com/search?q=${encodeURIComponent(`${query} 99Food ${place}`.trim())}`,
        },
        {
          name: "Keeta",
          detail: "Busca web de ofertas e restaurantes; confirme no app.",
          url: `https://www.google.com/search?q=${encodeURIComponent(`${query} Keeta ${place}`.trim())}`,
        },
        {
          name: "Restaurantes próximos",
          detail: currentLocation.coords
            ? "Mapa centrado na localização autorizada."
            : place
              ? `Resultados em ${place}.`
              : "Informe um CEP para refinar a região.",
          url: mapUrl.toString(),
        },
      ];
    }

    const providers = [
      {
        name: "Google Shopping",
        detail: "Busca ofertas anunciadas em várias lojas.",
        url: `https://www.google.com/search?tbm=shop&hl=pt-BR&gl=BR&q=${encodeURIComponent(shoppingQuery)}`,
      },
      {
        name: "Mercado Livre",
        detail: "Busca atual de anúncios no marketplace.",
        url: `https://lista.mercadolivre.com.br/${slug}`,
      },
      {
        name: "Amazon Brasil",
        detail: "Busca atual no catálogo da Amazon.",
        url: withQuery("https://www.amazon.com.br/s", "k", query),
      },
      {
        name: "Shopee",
        detail: "Busca atual no catálogo da Shopee.",
        url: withQuery("https://shopee.com.br/search", "keyword", query),
      },
      {
        name: "Magazine Luiza",
        detail: "Busca atual no catálogo da Magalu.",
        url: `https://www.magazineluiza.com.br/busca/${encodeURIComponent(query)}/`,
      },
      {
        name: "Temu",
        detail: "Busca atual no catálogo da Temu.",
        url: withQuery("https://www.temu.com/search_result.html", "search_key", query),
      },
      {
        name: "AliExpress",
        detail: "Busca atual no catálogo do AliExpress.",
        url: `https://pt.aliexpress.com/w/wholesale-${slug}.html`,
      },
      {
        name: "Casas Bahia",
        detail: "Busca web restrita a páginas da Casas Bahia.",
        url: siteSearch("casasbahia.com.br", query),
      },
      {
        name: "OLX",
        detail: "Busca atual de produtos usados e anúncios locais.",
        url: withQuery("https://www.olx.com.br/brasil", "q", query),
      },
    ];

    const categoryProviders = {
      technology: [
        {
          name: "KaBuM!",
          detail: "Busca atual no catálogo de tecnologia e games.",
          url: `https://www.kabum.com.br/busca/${encodeURIComponent(query)}`,
        },
        {
          name: "TerabyteShop",
          detail: "Busca web restrita à TerabyteShop.",
          url: siteSearch("terabyteshop.com.br", query),
        },
        {
          name: "Pichau",
          detail: "Busca web restrita a páginas da Pichau.",
          url: siteSearch("pichau.com.br", query),
        },
        {
          name: "Fast Shop",
          detail: "Busca web restrita a páginas da Fast Shop.",
          url: siteSearch("fastshop.com.br", query),
        },
      ],
      fashion: [
        {
          name: "SHEIN",
          detail: "Busca atual no catálogo da SHEIN.",
          url: `https://br.shein.com/pdsearch/${encodeURIComponent(query)}/`,
        },
        {
          name: "Lojas Renner",
          detail: "Busca web restrita a páginas da Renner.",
          url: siteSearch("lojasrenner.com.br", query),
        },
        {
          name: "Riachuelo",
          detail: "Busca web restrita a páginas da Riachuelo.",
          url: siteSearch("riachuelo.com.br", query),
        },
        { name: "C&A", detail: "Busca web restrita a páginas da C&A.", url: siteSearch("cea.com.br", query) },
        {
          name: "Netshoes",
          detail: "Busca web restrita a páginas da Netshoes.",
          url: siteSearch("netshoes.com.br", query),
        },
      ],
      beauty: [
        {
          name: "O Boticário",
          detail: "Busca web restrita a páginas de O Boticário.",
          url: siteSearch("boticario.com.br", query),
        },
        {
          name: "Sephora",
          detail: "Busca web restrita a páginas da Sephora Brasil.",
          url: siteSearch("sephora.com.br", query),
        },
        {
          name: "Beleza na Web",
          detail: "Busca web restrita a páginas da Beleza na Web.",
          url: siteSearch("belezanaweb.com.br", query),
        },
      ],
      home: [
        {
          name: "Leroy Merlin",
          detail: "Busca web restrita a páginas da Leroy Merlin.",
          url: siteSearch("leroymerlin.com.br", query),
        },
        {
          name: "MadeiraMadeira",
          detail: "Busca web restrita a páginas da MadeiraMadeira.",
          url: siteSearch("madeiramadeira.com.br", query),
        },
        {
          name: "Carrefour",
          detail: "Busca web restrita a páginas do Carrefour.",
          url: siteSearch("carrefour.com.br", query),
        },
      ],
      pets: [
        {
          name: "Petz",
          detail: "Busca web restrita a páginas da Petz.",
          url: siteSearch("petz.com.br", query),
        },
        {
          name: "Cobasi",
          detail: "Busca web restrita a páginas da Cobasi.",
          url: siteSearch("cobasi.com.br", query),
        },
        {
          name: "Petlove",
          detail: "Busca web restrita a páginas da Petlove.",
          url: siteSearch("petlove.com.br", query),
        },
      ],
      grocery: [
        {
          name: "Carrefour",
          detail: "Busca web restrita a páginas do Carrefour.",
          url: siteSearch("carrefour.com.br", query),
        },
        {
          name: "Pão de Açúcar",
          detail: "Busca web restrita a páginas do Pão de Açúcar.",
          url: siteSearch("paodeacucar.com", query),
        },
        {
          name: "iFood Mercado",
          detail: "Busca de mercados; informe seu endereço no iFood.",
          url: withQuery("https://www.ifood.com.br/busca", "q", query),
        },
      ],
      pharmacy: [
        {
          name: "Drogasil",
          detail: "Busca web restrita a páginas da Drogasil.",
          url: siteSearch("drogasil.com.br", query),
        },
        {
          name: "Drogaria São Paulo",
          detail: "Busca web restrita a páginas da Drogaria São Paulo.",
          url: siteSearch("drogariasaopaulo.com.br", query),
        },
        {
          name: "Pague Menos",
          detail: "Busca web restrita a páginas da Pague Menos.",
          url: siteSearch("paguemenos.com.br", query),
        },
        {
          name: "Panvel",
          detail: "Busca web restrita a páginas da Panvel.",
          url: siteSearch("panvel.com", query),
        },
      ],
      books: [
        {
          name: "Estante Virtual",
          detail: "Busca web restrita a livros na Estante Virtual.",
          url: siteSearch("estantevirtual.com.br", query),
        },
        {
          name: "Livrarias Curitiba",
          detail: "Busca web restrita a páginas das Livrarias Curitiba.",
          url: siteSearch("livrariascuritiba.com.br", query),
        },
        {
          name: "Livraria Leitura",
          detail: "Busca web restrita a páginas da Livraria Leitura.",
          url: siteSearch("leitura.com.br", query),
        },
      ],
      baby: [
        {
          name: "Alô Bebê",
          detail: "Busca web restrita a páginas da Alô Bebê.",
          url: siteSearch("alobebe.com.br", query),
        },
        {
          name: "Ri Happy",
          detail: "Busca web restrita a páginas da Ri Happy.",
          url: siteSearch("rihappy.com.br", query),
        },
        {
          name: "PBKIDS",
          detail: "Busca web restrita a páginas da PBKIDS.",
          url: siteSearch("pbkids.com.br", query),
        },
      ],
      sports: [
        {
          name: "Netshoes",
          detail: "Busca web restrita a páginas da Netshoes.",
          url: siteSearch("netshoes.com.br", query),
        },
        {
          name: "Centauro",
          detail: "Busca web restrita a páginas da Centauro.",
          url: siteSearch("centauro.com.br", query),
        },
        {
          name: "Decathlon",
          detail: "Busca web restrita a páginas da Decathlon Brasil.",
          url: siteSearch("decathlon.com.br", query),
        },
      ],
      automotive: [
        {
          name: "Connect Parts",
          detail: "Busca web restrita a páginas da Connect Parts.",
          url: siteSearch("connectparts.com.br", query),
        },
        {
          name: "AutoZ",
          detail: "Busca web restrita a páginas da AutoZ.",
          url: siteSearch("autoz.com.br", query),
        },
        {
          name: "PneuStore",
          detail: "Busca web restrita a páginas da PneuStore.",
          url: siteSearch("pneustore.com.br", query),
        },
      ],
    };

    return [...providers, ...(categoryProviders[category] || [])];
  }

  return storeSearches(query, requestedCategory);
}
