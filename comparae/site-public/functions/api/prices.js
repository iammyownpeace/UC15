import {selectedProduct} from "../../js/retail.js";
import raw from "../../components/products.json" with { type: "json" };
import { catalogData } from "../_shared/vtex.js";
import { checkCatalog } from "../_shared/catalog-links.js";
import { jsonResponse } from "../_shared/mercadolivre.js";

const products = raw.map(selectedProduct).filter(Boolean);
checkCatalog(products);
// No user-supplied URL, query, address or credentials go to a merchant.
const listings = products.flatMap(({ id, offers }) =>
  offers.filter((o) => o.seller).map((o) => ({ ...o, id })),
);
const lifetime = 15 * 60 * 1000;
let expires = 0;
let snapshot;

// null means the listing is no longer available. undefined means we could not verify it.
async function catalogPrice(offer, signal) {
  const link = new URL(offer.url);
  const sku = link.searchParams.get("skuId");
  const api = new URL("/api/catalog_system/pub/products/search?fq=skuId:" + sku, link.origin);
  const data = await catalogData(api, signal);
  if (!Array.isArray(data)) return;
  const product = data.find((p) => "/" + p.linkText + "/p" === link.pathname);
  const item = product?.items?.find((s) => s.itemId === sku);
  if (!item || (item.ean && item.ean !== offer.ean)) return null;
  if (!item.ean || !Array.isArray(item.sellers)) return;
  const vendor = item.sellers.find((s) => s.sellerId === offer.seller);
  if (!vendor) return null;
  const sale = vendor.commertialOffer;
  if (sale?.IsAvailable === false || sale?.AvailableQuantity === 0) return null;
  if (sale?.IsAvailable === true && sale.AvailableQuantity > 0) return sale.Price;
}

async function refresh() {
  const queue = [...listings];
  const results = [];
  const deadline = Date.now() + 12000;
  async function worker() {
    while (queue.length && Date.now() < deadline) {
      const offer = queue.shift();
      const signal = AbortSignal.timeout(Math.max(1, Math.min(6000, deadline - Date.now())));
      try {
        const price = await catalogPrice(offer, signal);
        if (
          price !== null &&
          !(Number.isFinite(price) && price > 0 && Math.round(price * 100) / 100 === price)
        )
          continue;
        results.push({ id: offer.id, url: offer.url, price, checkedAt: new Date().toISOString() });
      } catch {
        // A blocked page or timeout must not update the timestamp of a saved quote.
      }
    }
  }
  await Promise.all(Array.from({ length: 5 }, worker));
  return { results, attempted: listings.length - queue.length };
}

export async function onRequestGet() {
  if (!snapshot || Date.now() >= expires) {
    expires = Date.now() + lifetime;
    snapshot = refresh().catch((error) => {
      expires = 0;
      throw error;
    });
  }
  return jsonResponse(await snapshot);
}
