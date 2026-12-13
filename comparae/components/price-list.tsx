import { hrefFor } from "./router";
import { ArrowUpRight } from "lucide-react";
import { money, outside, priceSpread, safeUrl, useShop, type Product } from "./catalog";
import { quoteDate } from "./use-prices";

export function PriceList({ p, activeStore }: { p: Product; activeStore?: string }) {
  const { address, changeAddress } = useShop();
  const [best] = p.offers;
  const spread = p.cat === "delivery" ? null : priceSpread(p.offers);
  if (!best) {
    return (
      <div className="quotes quotes-empty">
        <p>{p.cat === "delivery" ? "Sem preço local. Confira sua cidade." : "Sem preços registrados"}</p>
        {p.cat === "delivery" ? (
          <button className="link-action" onClick={changeAddress}>
            {address.city ? "Trocar cidade" : "Cidade ou CEP"}
          </button>
        ) : (
          <a href={hrefFor("produto/" + p.id)}>
            Consultar lojas <ArrowUpRight size={16} />
          </a>
        )}
      </div>
    );
  }
  const delivery = p.cat === "delivery";
  const mixed = p.offers.some((o) => quoteDate(p, o) !== quoteDate(p, best));
  const commonCondition =
    p.offers.every((o) => o.condition === best.condition) && p.offers.length > 1 ? best.condition : undefined;
  const hasDifference = p.offers.some((o) => o.price > best.price);
  const tied = spread === 0;
  return (
    <div className="quotes">
      <ul aria-label={delivery ? "Preços por unidade" : "Preços por loja"}>
        {p.offers.map((o) => {
          const lowest = hasDifference && o.price === best.price;
          return (
            <li key={o.url + o.store}>
              <a
                className={
                  (lowest ? "quote lowest-quote" : "quote") + (activeStore === o.store ? " store-match" : "")
                }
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
                  {mixed && <span className="quote-terms"> {quoteDate(p, o)}</span>}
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
          delivery ? (
            <>
              <span>
                {address.city} · {address.state}
              </span>
              <strong>{p.offers.length + " " + (p.offers.length === 1 ? "unidade" : "unidades")}</strong>
            </>
          ) : (
            "Uma cotação"
          )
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
