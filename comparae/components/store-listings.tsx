import "./store-listings.css";
import { reduction } from "./market";
import { useState } from "react";
import { ArrowUpRight, SlidersHorizontal } from "lucide-react";
import { money, outside, priceSpread, safeUrl } from "./catalog";

export type Listing = {
  id: string;
  source: string;
  seller: string;
  title: string;
  url: string;
  image?: string;
  gtin?: string;
  groupId: string;
  brand: string;
  department?: string;
  related: boolean;
  price: number;
  listPrice?: number;
  originalPrice?: number;
  rating?: number;
  affiliate?: boolean;
  sponsored?: boolean;
  available?: boolean;
  checkedAt: string;
  condition?: string;
  deliveredTotal: number | null;
  shipping: { cost: number; method: string; deliveryDate?: string } | null;
};

const timestamp = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Sao_Paulo",
});
const total = (item: Listing) => item.deliveredTotal ?? Infinity;

function OfferCard({ group }: { group: Listing[] }) {
  const first = group[0];
  const freight = group.every((item) => Number.isFinite(item.deliveredTotal));
  const spread = priceSpread(freight ? group.map((x) => ({ price: x.deliveredTotal! })) : group);
  const cheapest = Math.min(...group.map((item) => (freight ? total(item) : item.price)));
  const stores = new Set(group.map((item) => item.source)).size;
  const image = group.find((item) => item.image)?.image;
  return (
    <article className="live-group">
      <header className="listing-title">
        {image && (
          <img
            src={safeUrl(image)}
            alt=""
            width="90"
            height="90"
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={(e) => {
              e.currentTarget.hidden = true;
            }}
          />
        )}
        <div>
          <small>{[first.brand, first.gtin && "GTIN " + first.gtin].filter(Boolean).join(" · ")}</small>
          <h3>{first.title}</h3>
          {spread !== null && (
            <small>
              {group.length} ofertas em {stores} {stores === 1 ? "loja" : "lojas"} ·{" "}
              <b className="saving">
                {(spread === 0 ? "Mesmo preço" : "Economia potencial de " + money(spread)) +
                  (freight ? " com frete" : " sem frete")}
              </b>
            </small>
          )}
        </div>
      </header>
      {group.map((item) => {
        const date = item.shipping?.deliveryDate;
        const reference = item.listPrice || item.originalPrice;
        return (
          <a
            className="offer"
            href={safeUrl(item.url)}
            {...outside}
            key={item.id}
            rel={item.affiliate ? "noopener noreferrer sponsored" : outside.rel}
            onClick={() => {
              if (item.affiliate)
                void fetch("/api/comercial", {
                  method: "POST",
                  keepalive: true,
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ action: "click", id: item.id }),
                }).catch(() => {});
            }}
          >
            <span>
              <b>{item.source}</b>
              {item.sponsored && <small>Patrocinado</small>}
              {item.affiliate && <small>Link de afiliado</small>}
              {item.rating && <small>★ {item.rating.toLocaleString("pt-BR")} de 5</small>}
              <small>
                {[
                  item.seller !== item.source && item.seller,
                  item.condition === "used" && "Usado",
                  item.title !== first.title && item.title,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </small>
              <small>
                {item.available && "Em estoque · "}
                <time dateTime={item.checkedAt}>
                  {item.affiliate ? "Importado" : "Consulta"} {timestamp.format(new Date(item.checkedAt))}
                </time>
              </small>
            </span>
            <span>
              {!!reference && reference > item.price && (
                <small>
                  Lista {money(reference)} · −{reduction(item)}%
                </small>
              )}
              <strong
                className={spread && (freight ? total(item) : item.price) === cheapest ? "saving" : undefined}
              >
                {money(item.price)}
              </strong>
              <small>
                {item.shipping && item.deliveredTotal !== null
                  ? "Frete " + money(item.shipping.cost) + " · Total " + money(item.deliveredTotal)
                  : "Frete a confirmar"}
              </small>
              {date && Number.isFinite(Date.parse(date)) && (
                <small>Entrega estimada em {new Date(date).toLocaleDateString("pt-BR")}</small>
              )}
            </span>
            <ArrowUpRight size={19} />
          </a>
        );
      })}
    </article>
  );
}

const initial = {
  brand: "",
  source: "",
  department: "",
  min: "",
  max: "",
  sort: "",
  multiple: false,
  stock: false,
  rating: "",
  discount: "",
};
export function StoreListings({ items }: { items: Listing[] }) {
  const [limit, setLimit] = useState(8);
  const [filters, setFilters] = useState(() => {
    const stores = new Map<string, Set<string>>();
    for (const item of items) {
      if (!item.groupId || item.related) continue;
      const group = stores.get(item.groupId) || new Set();
      group.add(item.source);
      stores.set(item.groupId, group);
    }
    return { ...initial, multiple: [...stores.values()].some((group) => group.size >= 2) };
  });
  const [open, setOpen] = useState(false);
  const [related, setRelated] = useState(false);
  function change(patch: Partial<typeof initial>) {
    setLimit(8);
    setFilters({ ...filters, ...patch });
  }
  const { min, max, sort, multiple } = filters;
  const fields = { source: "Loja", brand: "Marca", department: "Categoria da loja" };
  const keys = Object.keys(fields) as (keyof typeof fields)[];
  const entries = items.filter(
    (item) =>
      item &&
      typeof item.title === "string" &&
      Number.isFinite(item.price) &&
      item.price > 0 &&
      safeUrl(item.url) &&
      Number.isFinite(Date.parse(item.checkedAt)),
  );
  const buckets = new Map<string, Listing[]>();
  for (const item of entries) {
    if (
      keys.some((k) => filters[k] && filters[k] !== item[k]) ||
      (min && item.price < Number(min)) ||
      (max && item.price > Number(max)) ||
      (filters.stock && item.available !== true) ||
      (filters.rating && (item.rating || 0) < +filters.rating) ||
      (filters.discount && reduction(item) < +filters.discount)
    )
      continue;
    const key = item.groupId || item.id;
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key)!.push(item);
  }
  const groups = [...buckets.values()].filter((g) => !multiple || new Set(g.map((i) => i.source)).size > 1);
  const exact = groups.filter((g) => !g[0].related);
  const other = groups.length - exact.length;
  const showRelated = related || !exact.length;
  const visible = showRelated ? groups : exact;
  const storeCount = (g: Listing[]) => new Set(g.map((i) => i.source)).size;
  visible.sort((a, b) => Number(a[0].related) - Number(b[0].related) || storeCount(b) - storeCount(a));
  const byPrice = (a: Listing, b: Listing) =>
    (sort === "total"
      ? total(a) - total(b)
      : sort === "high"
        ? b.price - a.price
        : sort === "discount"
          ? reduction(b) - reduction(a)
          : 0) || a.price - b.price;
  for (const g of visible) g.sort(byPrice);
  if (sort) visible.sort((a, b) => byPrice(a[0], b[0]));
  return (
    <>
      <div className="listing-tools">
        <b role="status">
          {visible.length} {visible.length === 1 ? "produto" : "produtos"}
        </b>
        <button className="secondary" aria-expanded={open} onClick={() => setOpen(!open)}>
          <SlidersHorizontal size={16} />
          Filtros
          {keys.some((k) => filters[k]) ||
          multiple ||
          min ||
          max ||
          filters.stock ||
          filters.rating ||
          filters.discount
            ? " •"
            : ""}
        </button>
        <label className="select">
          <span className="sr-only">Ordenar ofertas das lojas</span>
          <select value={sort} onChange={(e) => change({ sort: e.target.value })}>
            <option value="">Relevância</option>
            <option value="price">Menor preço</option>
            <option value="high">Maior preço</option>
            <option value="discount">Maior desconto</option>
            <option value="total">Total com frete</option>
          </select>
        </label>
      </div>
      {open && (
        <div className="filters listing-filters">
          {keys.map((k) => {
            const choices = [...new Set(entries.map((item) => item[k]).filter(Boolean))].sort();
            if (!choices.length) return null;
            return (
              <label key={k}>
                {fields[k]}
                <select
                  value={filters[k]}
                  onChange={(e) =>
                    change({
                      [k]: e.target.value,
                      ...(k === "source" && e.target.value ? { multiple: false } : {}),
                    })
                  }
                >
                  <option value="">Todas</option>
                  {choices.map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </label>
            );
          })}
          {(["min", "max"] as const).map((k) => (
            <label key={k}>
              {k === "min" ? "De R$" : "Até R$"}
              <input
                type="number"
                inputMode="decimal"
                min="0"
                step=".01"
                value={filters[k]}
                placeholder="Sem limite"
                onChange={(e) => change({ [k]: e.target.value })}
              />
            </label>
          ))}
          <label>
            Avaliação mínima
            <select value={filters.rating} onChange={(e) => change({ rating: e.target.value })}>
              <option value="">Qualquer nota</option>
              {[3, 4, 4.5, 5].map((n) => (
                <option value={n} key={n}>
                  {n} estrelas
                </option>
              ))}
            </select>
          </label>
          <label>
            Desconto mínimo
            <select value={filters.discount} onChange={(e) => change({ discount: e.target.value })}>
              <option value="">Todos</option>
              {[5, 10, 20, 30, 50].map((n) => (
                <option value={n} key={n}>
                  {n}%
                </option>
              ))}
            </select>
          </label>
          <label className="multi-price">
            <input
              type="checkbox"
              checked={filters.stock}
              onChange={(e) => change({ stock: e.target.checked })}
            />
            Em estoque
          </label>
          <label className="multi-price">
            <input
              type="checkbox"
              checked={multiple}
              onChange={(e) => change({ multiple: e.target.checked })}
            />
            Em duas ou mais lojas
          </label>
          <button className="link-action" onClick={() => change(initial)}>
            Limpar filtros
          </button>
        </div>
      )}
      {sort === "total" && (
        <p className="listing-note">
          {visible.some((g) => Number.isFinite(total(g[0])))
            ? "Totais conhecidos primeiro. As demais ofertas estão em ordem de preço."
            : "Nenhuma loja informou o frete. A ordem considera só o preço do produto."}
        </p>
      )}
      {other > 0 &&
        (exact.length ? (
          <button
            className="link-action"
            aria-pressed={related}
            onClick={() => {
              setRelated(!related);
              setLimit(8);
            }}
          >
            {related ? "Ocultar resultados relacionados" : "Incluir resultados relacionados (" + other + ")"}
          </button>
        ) : (
          <p className="listing-note">Só encontramos resultados relacionados. Confira a versão do produto.</p>
        ))}
      {!visible.length && (
        <p>
          {Number(min) > Number(max) && max
            ? "O preço mínimo supera o máximo."
            : "Nenhuma oferta com esses filtros."}{" "}
          <button className="link-action" onClick={() => change(initial)}>
            Limpar filtros
          </button>
        </p>
      )}
      {visible.slice(0, limit).map((group) => (
        <div key={group[0].groupId || group[0].id}>
          {group[0].related && exact.length > 0 && (
            <small className="related-label">Resultado relacionado</small>
          )}
          <OfferCard group={group} />
        </div>
      ))}
      {limit < visible.length && (
        <button className="secondary" onClick={() => setLimit(limit + 8)}>
          Mais ofertas
        </button>
      )}
    </>
  );
}
