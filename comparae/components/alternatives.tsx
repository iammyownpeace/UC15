import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { alternatives, profile } from "../js/selection";
import { money, useShop, type Product, type Quote } from "./catalog";
import { hrefFor } from "./router";
import { quoteDate } from "./use-prices";
import "./alternatives.css";

export function OtherStores({ p }: { p: Product }) {
  const { catalog } = useShop();
  if (p.cat === "delivery") return null;
  const matches = alternatives(p, catalog, 2) as { p: Product; offer: Quote }[];
  if (!matches.length) return null;
  return (
    <div className="more-stores">
      <b>Similares em outras lojas</b>
      {matches.map(({ p: other, offer }) => (
        <a
          key={other.id}
          href={hrefFor("produto/" + other.id)}
          title={other.name + " · " + quoteDate(other, offer)}
        >
          <img alt="" loading="lazy" src={other.photo} onError={(e) => (e.currentTarget.hidden = true)} />
          <span>
            <b>{offer.store}</b>
            <small>{other.name}</small>
          </span>
          <strong>{money(offer.price)}</strong>
          <ArrowUpRight size={13} />
        </a>
      ))}
    </div>
  );
}
export function labels(p: Product) {
  const { size } = profile(p);
  const color = p.detail
    .split(" · ")
    .slice(1)
    .filter((v) => !v.startsWith("Tam.") && v !== size);
  return [size && "Tam. " + size.toUpperCase(), ...color, p.name].filter(Boolean).join(" · ");
}
export function ItemGroup({
  models,
  children,
}: {
  models: Product[];
  children: (p: Product, choose: React.ReactNode) => React.ReactNode;
}) {
  const [id, select] = useState("");
  const choice = models.find((v) => v.id === id) || models[0];
  return (
    <>
      {children(
        choice,
        models.length > 1 && (
          <label className="variant-select">
            <span>{profile(choice).size ? "Tamanho" : "Versão"}</span>
            <select
              value={choice.id}
              aria-label={"Escolher variação de " + choice.name}
              onChange={(e) => select(e.target.value)}
            >
              {models.map((p) => (
                <option key={p.id} value={p.id}>
                  {labels(p)} · {money(p.offers[0].price)}
                </option>
              ))}
            </select>
          </label>
        ),
      )}
    </>
  );
}
