// Every price has a specific destination. A price research site is never the purchase URL.
import {catalogs} from "./vtex.js";
const storefronts = {
  ...Object.fromEntries(catalogs.map(s=>[s.name,[s.host]])),
  Amazon: ["www.amazon.com.br"],
  "KaBuM!": ["www.kabum.com.br"],
  Carrefour: ["www.carrefour.com.br"],
  "Fast Shop": ["site.fastshop.com.br"],
  Bemol: ["www.bemol.com.br"],
  adidas: ["www.adidas.com.br"],
  Shopee: ["shopee.com.br"],
  Webcontinental: ["www.webcontinental.com.br"],
  LG: ["www.lg.com"],
  "O Boticário": ["www.boticario.com.br"],
  Magalu: ["www.magazineluiza.com.br", "www.magazinevoce.com.br"],
  "Ipê Informática": ["informaticaipe.com.br"],
  "Live Store": ["www.livestoreonline.com.br"],
  "Pague Menos": ["www.paguemenos.com.br"],
  "Drogarias Pacheco": ["www.drogariaspacheco.com.br"],
  "Drogaria São Paulo": ["www.drogariasaopaulo.com.br"],
  "Saldão da Informática": ["www.saldaodainformatica.com.br"],
  "C&A":["www.cea.com.br"],"Ri Happy":["www.rihappy.com.br"],"Livrarias Curitiba":["www.livrariascuritiba.com.br"],"Drogaria Venancio":["www.drogariavenancio.com.br"],
  Cobasi: ["www.cobasi.com.br"],
  "Alô Bebê":["www.alobebe.com.br"], "PBKids":["www.pbkids.com.br"], "Época Cosméticos":["www.epocacosmeticos.com.br"],
  "Chilli Beans":["loja.chillibeans.com.br"],
  Motorola:["www.motorola.com.br"],"Authentic Feet":["www.authenticfeet.com.br"],
  Hering: ["www.hering.com.br"],
  Karsten: ["www.karsten.com.br"],
  "Loja Plasútil": ["www.lojaplasutil.com.br"],
};

export function checkCatalog(products) {
  const ids = new Set();
  const pages = new Set();
  for (const p of products) {
    if (!p.id || ids.has(p.id)) throw Error("ID de produto repetido ou vazio");
    ids.add(p.id);
    const stores = new Set();
    for (const o of p.offers) {
      const fail = () => {
        throw Error("Confira a oferta de " + p.id + " em " + o.store);
      };
      const url = new URL(o.url);
      const delivery = p.cat === "delivery";
      const allowed = delivery ? ["99app.com"] : storefronts[o.store];
      if (
        !allowed?.includes(url.hostname) ||
        url.protocol !== "https:" ||
        url.port ||
        url.username ||
        url.password ||
        url.pathname === "/" ||
        stores.has(o.store) ||
        !Number.isFinite(o.price) ||
        o.price <= 0 ||
        Math.round(o.price * 100) / 100 !== o.price ||
        !/^\d{4}-\d\d-\d\d$/.test(p.date)
      )
        fail();
      if (delivery ? !/^\/99food\/[^/]+\/[^/]+\/\d+\/$/.test(url.pathname) : pages.has(url.href)) fail();
      if (o.seller && (!/^\d+$/.test(url.searchParams.get("skuId") || "") || !o.ean || o.sku)) fail();
      if (o.sourceUrl && new URL(o.sourceUrl).origin !== "https://www.zip3.com.br") fail();
      stores.add(o.store);
      pages.add(url.href);
    }
  }
}
