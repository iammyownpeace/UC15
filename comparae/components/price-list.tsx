import { hrefFor } from "./router";
import { ArrowUpRight } from "lucide-react";
import { money, outside, priceSpread, safeUrl, type Product } from "./catalog";
import { quoteDate } from "./use-prices";

export function PriceList({ p }: { p: Product }) {
  const [best] = p.offers;
  const spread = priceSpread(p.offers);
  if (!best) {
    return (
      <div className="quotes quotes-empty">
        <p>Sem preços registrados</p>
        <a href={hrefFor("produto/" + p.id)}>
          Consultar lojas <ArrowUpRight size={16} />
        </a>
      </div>
    );
  }
  const delivery = p.cat === "delivery";
  const mixed = p.offers.some((o) => !!o.checkedAt !== !!best.checkedAt);
  const commonCondition =
    p.offers.every((o) => o.condition === best.condition) && p.offers.length > 1 ? best.condition : undefined;
  const tied = spread === 0;
  return (
    <div className="quotes">
      <ul aria-label={delivery ? "Preços por unidade" : "Preços por loja"}>
        {p.offers.map((o) => {
          const lowest = spread !== null && !tied && o.price === best.price;
          return (
            <li key={o.url + o.store}>
              <a
                className={lowest ? "quote lowest-quote" : "quote"}
                href={safeUrl(o.url)}
                {...outside}
                title={
                  (delivery ? "Abrir cardápio" : "Abrir loja") + " · " + o.note + " · " + quoteDate(p, o)
                }
              >
                <span className="quote-store">
                  {o.store}
                  {o.condition && !commonCondition && (
                    <span className="quote-terms" aria-hidden="true">
                      {o.condition}
                    </span>
                  )}
                  {mixed && <span className="quote-terms">{quoteDate(p, o)}</span>}
                  <span className="sr-only">
                    {" "}
                    · {o.note}
                    {lowest ? " · menor preço" : ""}
                  </span>
                </span>
                <strong>{money(o.price)}</strong>
                <ArrowUpRight size={14} aria-hidden="true" />
              </a>
            </li>
          );
        })}
      </ul>
      <div className="quote-summary">
        {spread === null ? (
          "Uma cotação"
        ) : tied ? (
          "Mesmo preço"
        ) : (
          <>
            <span>Diferença</span>
            <strong>{money(spread)}</strong>
          </>
        )}
      </div>
      <small className="quote-date">
        {[
          commonCondition,
          !mixed && quoteDate(p, best),
          delivery ? "99Food · taxas à parte" : "frete à parte",
        ]
          .filter(Boolean)
          .join(" · ")}
      </small>
    </div>
  );
}
