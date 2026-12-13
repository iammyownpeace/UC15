// Shared between the HTML generator and client navigation.
import { showcases, poster } from "./showcases.js";
export const categoryNames = Object.fromEntries(Object.entries(showcases).map(([id, c]) => [id, c.name]));

export const tools = {planos:"Planos",conta:"Minha conta",alertas:"Alertas de preço",ferramentas:"Ferramentas",orcamento:"Comparaê Budget",carrinho:"Carrinho inteligente",lens:"Comparaê Lens",setup:"Comparaê Setup",ia:"Comparaê AI",lojas:"Comparaê Trust",painel:"Painel administrativo"};
export const privatePages=["conta","alertas","painel","carrinho","ia"];
const pages = {
 ...Object.fromEntries(Object.entries(tools).map(([route,name])=>[route,[name+" | Comparaê","Acesse "+name+" no Comparaê e acompanhe seus produtos e compras."]])),
 planos:["Planos | Comparaê","Conheça o plano gratuito e veja os recursos em planejamento para o Comparaê Pro."],
  inicio: [
    "Comparaê — Compare preços de produtos e delivery",
    "Compare preços de produtos e refeições, veja a diferença em reais entre lojas e simule o total com frete no Comparaê.",
  ],
  catalogo: [
    "Catálogo de produtos e delivery | Comparaê",
    "Encontre celulares, games, produtos para casa, refeições e mais. Filtre por faixa de preço e compare as ofertas de diferentes lojas.",
  ],
  comparar: [
    "Comparar produtos e calcular frete | Comparaê",
    "Compare até quatro produtos lado a lado, inclua o frete de cada loja e descubra o menor total para sua compra.",
  ],
  "como-funciona": [
    "Como comparar preços | Comparaê",
    "Entenda a origem dos preços, os horários de consulta, os filtros, o uso do CEP e a comparação de frete e taxas.",
  ],
};

export const sections = Object.keys(pages);

export function publicPath(route) {
  if (route === "inicio") return "/";
  if (route === "catalogo" || route === "categorias") return "/produtos/";
  return "/" + route + "/";
}

export function pageInfo(route, products) {
  const [section, id] = route.split("/");
  const item = section === "produto" && products.find((p) => p.id === id);
  const category = section === "categoria" && Object.hasOwn(categoryNames, id) && categoryNames[id];
  const [title, description] = item
    ? [
        item.name + " — preços | Comparaê",
        "Veja preços de " +
          item.name +
          " (" +
          item.detail +
          "). Confira " +
          (item.cat === "delivery"
            ? "o cardápio por unidade e as taxas de entrega."
            : "lojas, condições de pagamento e frete antes de comprar."),
      ]
    : category
      ? [
          "Comparar preços de " + category + " | Comparaê",
          "Consulte preços de " +
            category.toLowerCase() +
            " no Comparaê. Veja as opções de cada loja, filtre por valor e compare o custo com entrega.",
        ]
      : Object.hasOwn(pages, route)
        ? pages[route]
        : [
            route === "favoritos"
              ? "Meus favoritos | Comparaê"
              : route.startsWith("buscar=")
                ? "Resultados da busca | Comparaê"
                : "Página não encontrada | Comparaê",
            pages.inicio[1],
          ];
  const image = category ? poster(id) : item ? item.photo : "assets/vitrine.webp";
  return { title, description, image };
}
