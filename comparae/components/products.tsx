import { DeliveryNotice } from "./delivery";
import { ItemGroup, OtherStores } from "./alternatives";
import { hasAlternative, selectedProduct, profile, diversify } from "../js/selection";
import {
  Gallery,
  Meal,
  Freight,
  Verified,
  StoreShelf,
  canCheck,
  brandOf,
  reduction,
  maxReduction,
  useVerified,
  similar,
} from "./market";
import { hrefFor } from "./router";
import { useState, type PointerEvent } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  Heart,
  Scale,
  SlidersHorizontal,
  Trash2,
  X,
  ZoomIn,
} from "lucide-react";
import {
  amount,
  categories,
  category,
  money,
  outside,
  priceSpread,
  productCode,
  product,
  safeUrl,
  useShop,
  type Product,
  type Quote,
} from "./catalog";
import { Offers } from "./live-offers";
import { History } from "./history";
import { PriceList } from "./price-list";
import { thumbnail } from "../js/showcases";

import { quoteDate } from "./use-prices";

function missingPhoto(event: React.SyntheticEvent<HTMLImageElement>) {
  const image = event.currentTarget;
  if (!image.dataset.unavailable) {
    image.dataset.unavailable = "true";
    image.alt = "Foto indisponível";
    image.src = "assets/unavailable.svg";
  }
}
export function Categories() {
  return (
    <div className="categories">
      {categories.map(({ id, name, tint }) => (
        <a href={hrefFor("categoria/" + id)} key={id}>
          <span className="cat-icon" data-type={id} style={{ backgroundColor: tint }}>
            <img src={thumbnail(id)} width="104" height="104" alt="" draggable={false} decoding="async" />
          </span>
          {name}
        </a>
      ))}
    </div>
  );
}
export function Breadcrumb({ name, parent }: { name: string; parent?: string }) {
  return (
    <nav className="crumbs" aria-label="Caminho">
      <a href={hrefFor("inicio")}>Início</a>
      {parent && (
        <>
          <i>/</i>
          <a href={hrefFor("categoria/" + parent)}>{category(parent)?.name}</a>
        </>
      )}
      <i>/</i>
      <span>{name}</span>
    </nav>
  );
}
export function Empty({ title, detail }: { title: string; detail: string }) {
  return (
    <div className="empty">
      <Heart size={32} />
      <h2>{title}</h2>
      <p>{detail}</p>
      <a className="primary" href={hrefFor("catalogo")}>
        Explorar produtos <ArrowRight size={17} />
      </a>
    </div>
  );
}
function Save({ p }: { p: Product }) {
  const { favorites, favorite } = useShop();
  const saved = favorites.includes(p.id);
  const title = (saved ? "Remover dos favoritos" : "Adicionar aos favoritos") + " · " + p.name;
  return (
    <button
      className="save"
      aria-label={title}
      title={title}
      aria-pressed={saved}
      onClick={() => favorite(p.id)}
    >
      <Heart size={20} fill={saved ? "currentColor" : "none"} />
    </button>
  );
}
function CompareButton({ p }: { p: Product }) {
  const { selected, compare } = useShop();
  const active = selected.includes(p.id);
  return (
    <button className="compare-button" aria-pressed={active} onClick={() => compare(p.id)}>
      {active ? <Check size={17} /> : <Scale size={17} />}
      {active ? "Selecionado" : "Comparar"}
    </button>
  );
}
const fine = matchMedia("(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)");
export function tilt(event: PointerEvent<HTMLElement>) {
  if (!fine.matches || event.pointerType !== "mouse") return;
  const node = event.currentTarget;
  const box = node.getBoundingClientRect();
  const x = (event.clientX - box.left) / box.width - 0.5;
  const y = (event.clientY - box.top) / box.height - 0.5;
  node.style.setProperty("--ry", 14 * x + "deg");
  node.style.setProperty("--rx", -12 * y + "deg");
  node.style.setProperty("--pan-x", 16 * x + "px");
  node.style.setProperty("--pan-y", 14 * y + "px");
}
export function reset(event: PointerEvent<HTMLElement>) {
  for (const key of ["--ry", "--rx", "--pan-x", "--pan-y"]) event.currentTarget.style.removeProperty(key);
}
function Price({ p }: { p: Product }) {
  if (!p.offers.length)
    return (
      <div className="price">
        <small>Preço sob consulta</small>
        <strong>Consultar lojas</strong>
      </div>
    );
  return (
    <div className="price">
      <small>
        {p.cat === "delivery" ? "A partir de" : p.offers.length > 1 ? "Menor preço" : "Preço"} ·{" "}
        {quoteDate(p, p.offers[0])}
      </small>
      <strong>{money(amount(p))}</strong>
    </div>
  );
}
function Card({
  p,
  activeStore,
  selector,
  showSimilar,
}: {
  p: Product;
  activeStore?: string;
  selector?: React.ReactNode;
  showSimilar?: boolean;
}) {
  const href = hrefFor("produto/" + p.id);
  return (
    <article className="card">
      <Save p={p} />
      <a className="card-link" href={href} onPointerMove={tilt} onPointerLeave={reset}>
        <div className={"picture " + p.cat}>
          <img
            onError={missingPhoto}
            referrerPolicy="no-referrer"
            src={p.photo}
            loading="lazy"
            decoding="async"
            alt=""
          />
        </div>
        <div className="card-info">
          {!!maxReduction(p) && <span className="rebate">Até −{maxReduction(p)}% sobre a lista</span>}
          <small>
            {p.cat === "delivery" ? p.detail.split(" · ")[0] : category(p.cat)?.name}
            {p.offers[0]?.rating ? " · ★ " + p.offers[0].rating.toLocaleString("pt-BR") : ""}
          </small>
          <h3>
            <ArrowRight size={17} aria-hidden="true" />
            {p.name}
          </h3>
        </div>
      </a>
      {selector}
      <PriceList p={p} activeStore={activeStore} />
      {showSimilar && <OtherStores p={p} />}
      <div className="card-actions">
        <CompareButton p={p} />
        <a href={href} aria-label={"Ver detalhes de " + p.name}>
          Detalhes <ArrowRight size={16} />
        </a>
      </div>
    </article>
  );
}

function openStores(items: Product[]) {
  return [...new Set(items.flatMap((p) => p.offers.map((o) => o.store)))].sort();
}
export function Grid({
  items: supplied,
  title,
  home = false,
  section = "",
  browse = false,
}: {
  items?: Product[];
  title: string;
  home?: boolean;
  section?: string;
  browse?: boolean;
}) {
  const { catalog } = useShop();
  const browsing = (browse || home || !!section || !supplied) && section !== "delivery";
  const sourceItems = supplied ?? catalog.filter((p) => p.cat !== "delivery" || p.offers.length);
  const items: Product[] = browsing ? sourceItems.map(selectedProduct).filter(Boolean) : sourceItems;
  const [size, selectSize] = useState("");
  const [different, requireSpread] = useState(false);
  const [view, setView] = useState("");
  const changeView = (next: string) => {
    setView(next);
    setMultiple(false);
    setLimit(home ? 8 : 12);
  };
  const [limit, setLimit] = useState(home ? 8 : 12);
  const [sort, setSort] = useState("");
  const [brandStore, setBrandStore] = useState("");
  const stores = section === "delivery" ? [] : openStores(items.filter((p) => p.cat !== "delivery"));
  const [cat, setCat] = useState("");
  const [brand, chooseBrand] = useState(""),
    [stars, rate] = useState(""),
    [off, discount] = useState(""),
    [stock, available] = useState(false),
    [floor, min] = useState("");
  const [cap, setCap] = useState("");
  const [open, setOpen] = useState(false);
  const [multiple, setMultiple] = useState(false);
  const choices = categories.filter((c) => items.some((p) => p.cat === c.id));
  const filtered = !!(
    size ||
    different ||
    brand ||
    stars ||
    off ||
    stock ||
    floor ||
    cat ||
    brandStore ||
    multiple ||
    cap
  );
  function resetFilters() {
    setView("");
    selectSize("");
    requireSpread(false);
    chooseBrand("");
    rate("");
    discount("");
    available(false);
    min("");
    setCap("");
    setCat("");
    setBrandStore("");
    setMultiple(false);
    setSort("");
    setLimit(home ? 8 : 12);
  }
  const matched = items.flatMap((p) => {
    if (
      (cat && p.cat !== cat) ||
      (size && profile(p).size !== size) ||
      (different && !priceSpread(p.offers)) ||
      (brand && brandOf(p)?.toLocaleLowerCase("pt-BR") !== brand) ||
      (multiple && p.offers.length < 2)
    )
      return [];
    if (!brandStore && !floor && !cap && !off && !stars && !stock) return [p];
    const offers = p.offers.filter(
      (o) =>
        (!brandStore || (section === "delivery" ? brandOf(p) === brandStore : o.store === brandStore)) &&
        (!floor || o.price >= +floor) &&
        (!cap || o.price <= +cap) &&
        (!off || reduction(o) >= +off) &&
        (!stars || (o.rating || 0) >= +stars) &&
        (!stock || (o.available === true && !!o.checkedAt && Date.now() - Date.parse(o.checkedAt) < 960000)),
    );
    if (!offers.length) return [];
    const shown =
      brandStore && section !== "delivery"
        ? p.offers.filter((o) => o.store !== brandStore || offers.includes(o))
        : offers;
    if ((multiple && shown.length < 2) || (different && !priceSpread(shown))) return [];
    return [{ ...p, offers: shown }];
  });
  const same = browsing ? matched.filter((p) => p.cat !== "delivery" && p.offers.length >= 2) : [];
  const three = same.filter((p) => p.offers.length >= 3);
  const options = browsing ? matched.filter((p) => p.cat !== "delivery" && !!profile(p).kind) : [];
  const withMatches =
    view === "similar" || (!same.length && browsing) ? options.filter((p) => hasAlternative(p, catalog)) : [];
  const mode = !browsing ? "all" : view || (same.length ? "same" : withMatches.length ? "similar" : "all");
  let list = mode === "same" ? same : mode === "three" ? three : mode === "similar" ? withMatches : matched;
  if (browsing && !sort) {
    if (mode === "similar")
      list = [...list].sort((a, b) => Number(a.offers.length > 1) - Number(b.offers.length > 1));
    else
      list = [...list].sort(
        (a, b) =>
          Number(b.offers.length > 1) - Number(a.offers.length > 1) ||
          Number(!!(priceSpread(b.offers) || 0)) - Number(!!(priceSpread(a.offers) || 0)) ||
          b.offers.length - a.offers.length,
      );
    list = diversify(list, !section && !cat);
  }
  const filterPrice = (p: Product) =>
    brandStore && section !== "delivery" ? p.offers.find((o) => o.store === brandStore)?.price : amount(p);
  const filterDiscount = (p: Product) =>
    brandStore
      ? Math.max(0, ...p.offers.filter((o) => o.store === brandStore).map(reduction))
      : maxReduction(p);
  if (sort === "discount") list.sort((a, b) => filterDiscount(b) - filterDiscount(a));
  if (sort === "low") list.sort((a, b) => (filterPrice(a) ?? Infinity) - (filterPrice(b) ?? Infinity));
  if (sort === "high") list.sort((a, b) => (filterPrice(b) ?? -1) - (filterPrice(a) ?? -1));
  if (sort === "name") list.sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  if (sort === "spread") list.sort((a, b) => (priceSpread(b.offers) ?? -1) - (priceSpread(a.offers) ?? -1));
  if (section === "delivery" && !sort) list.sort((a, b) => b.offers.length - a.offers.length);
  const groups = new Map<string, Product[]>();
  for (const p of list) {
    const id =
      browsing && ["roupas", "calcados"].includes(p.cat) && p.offers.length
        ? p.cat + "-" + profile(p).shape
        : p.id;
    const group = groups.get(id);
    if (group) group.push(p);
    else groups.set(id, [p]);
  }
  const cards = [...groups.entries()];
  return (
    <section className="block">
      {section && (
        <>
          <StoreShelf
            section={section}
            items={items}
            store={brandStore}
            choose={(s) => {
              resetFilters();
              setBrandStore(s);
            }}
          />
          {section !== "delivery" && <Verified key={section + brandStore} items={items} store={brandStore} />}
        </>
      )}
      <div className="section-title grid-title">
        <h2>
          {title}
          {!home && <small className="product-count"> {cards.length.toLocaleString("pt-BR")}</small>}
        </h2>
        <div className="options">
          <button className="secondary" aria-expanded={open} onClick={() => setOpen(!open)}>
            <SlidersHorizontal size={16} />
            Filtros{filtered ? " •" : ""}
          </button>
          <label className="sort-select">
            <select aria-label="Ordenar produtos" value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="">Relevância</option>
              <option value="low">Menor preço</option>
              <option value="high">Maior preço</option>
              {section !== "delivery" && <option value="discount">Maior desconto</option>}
              <option value="spread">Maior diferença</option>
              <option value="name">Nome A–Z</option>
            </select>
            <ChevronDown size={16} />
          </label>
        </div>
      </div>
      {browsing && (
        <>
          <div role="group" aria-label="Tipo de comparação" className="source-tabs">
            {(
              [
                ["same", "2+ lojas", same.length],
                ["three", "3+ lojas", three.length],
                ["similar", "Modelos similares", options.length],
                ["all", "Todas as fichas", matched.length],
              ] as const
            ).map(([k, label, count]) => (
              <button
                type="button"
                key={k}
                disabled={!count && k !== "all"}
                aria-pressed={mode === k}
                onClick={() => changeView(k)}
              >
                {label}
                {k !== "similar" && <b>{count.toLocaleString("pt-BR")}</b>}
              </button>
            ))}
          </div>
          <p className="source-note" role="status">
            {mode === "similar"
              ? "Alternativas do mesmo tipo em outras lojas. Os modelos e tamanhos podem mudar."
              : mode === "all"
                ? "Inclui produtos com apenas uma oferta nas lojas selecionadas."
                : "A mesma versão em lojas diferentes. A diferença considera os preços sem frete."}
            {cards.length < list.length
              ? " " +
                list.length.toLocaleString("pt-BR") +
                " variações agrupadas em " +
                cards.length.toLocaleString("pt-BR") +
                " cartões."
              : ""}
          </p>
        </>
      )}
      {open && (
        <div className="filters smart-filters">
          {browsing && (
            <label className="multi-price">
              <input
                type="checkbox"
                checked={different}
                onChange={(e) => {
                  requireSpread(e.target.checked);
                  setView("");
                }}
              />
              Só preços diferentes
            </label>
          )}
          {browsing && items.some((p) => profile(p).size) && (
            <label>
              Tamanho
              <select
                value={size}
                onChange={(e) => {
                  selectSize(e.target.value);
                  setView("");
                }}
              >
                <option value="">Todos</option>
                {[...new Set(items.map((p) => profile(p).size).filter(Boolean))]
                  .sort((a, b) => String(a).localeCompare(String(b), "pt-BR", { numeric: true }))
                  .map((v) => (
                    <option key={v} value={v}>
                      {String(v).toUpperCase()}
                    </option>
                  ))}
              </select>
            </label>
          )}
          <label>
            {section === "delivery" ? "Rede" : "Marca"}
            <select value={brand} onChange={(e) => chooseBrand(e.target.value)}>
              <option value="">Todas</option>
              {[
                ...new Map(
                  items
                    .map((p) => brandOf(p))
                    .filter(Boolean)
                    .map((b) => [b!.toLocaleLowerCase("pt-BR"), b!]),
                ).entries(),
              ]
                .sort((a, b) => a[0].localeCompare(b[0], "pt-BR"))
                .map(([id, b]) => (
                  <option key={id} value={id}>
                    {b}
                  </option>
                ))}
            </select>
          </label>
          {section !== "delivery" && (
            <>
              <label>
                Avaliação mínima
                <select value={stars} onChange={(e) => rate(e.target.value)}>
                  <option value="">Qualquer nota</option>
                  {[3, 4, 4.5, 5].map((n) => (
                    <option key={n} value={n}>
                      {n.toLocaleString("pt-BR")} estrelas
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Desconto mínimo
                <select value={off} onChange={(e) => discount(e.target.value)}>
                  <option value="">Todos</option>
                  {[1, 5, 10, 15, 20, 30, 50].map((n) => (
                    <option key={n} value={n}>
                      {n}% sobre a lista
                    </option>
                  ))}
                </select>
              </label>
              <label className="multi-price">
                <input type="checkbox" checked={stock} onChange={(e) => available(e.target.checked)} />
                Estoque confirmado agora
              </label>
            </>
          )}
          <label>
            Preço mínimo em R$
            <input type="number" min="0" step=".01" value={floor} onChange={(e) => min(e.target.value)} />
          </label>
          {stores.length > 1 && (
            <label>
              Com oferta em
              <select
                value={brandStore}
                onChange={(e) => {
                  setView("");
                  setBrandStore(e.target.value);
                  setLimit(24);
                }}
              >
                <option value="">Todas as lojas</option>
                {stores.map((store) => (
                  <option key={store}>{store}</option>
                ))}
              </select>
            </label>
          )}
          {choices.length > 1 && (
            <label>
              Categoria
              <select
                value={cat}
                onChange={(e) => {
                  setView("");
                  setCat(e.target.value);
                }}
              >
                <option value="">Todas</option>
                {choices.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label>
            Preço máximo em R$
            <input
              type="number"
              inputMode="decimal"
              min="0"
              step="0.01"
              placeholder="Sem limite"
              value={cap}
              onChange={(e) => setCap(e.target.value)}
            />
          </label>
          {!browsing && (
            <label className="multi-price">
              <input type="checkbox" checked={multiple} onChange={(e) => setMultiple(e.target.checked)} />
              Com dois ou mais preços
            </label>
          )}
          <button className="link-action" onClick={resetFilters}>
            Limpar filtros
          </button>
        </div>
      )}
      {brandStore && section !== "delivery" && (
        <p className="active-price-note">
          Filtros aplicados às ofertas de {brandStore}. Os cartões também mostram outras lojas para
          comparação.
        </p>
      )}
      {list.length ? (
        <div className="grid-products">
          {cards.slice(0, limit).map(([id, models]) => (
            <ItemGroup key={id} models={models}>
              {(p, selector) => (
                <Card
                  key={p.id}
                  p={p}
                  selector={selector}
                  activeStore={brandStore}
                  showSimilar={mode === "similar" || (browsing && p.offers.length === 1)}
                />
              )}
            </ItemGroup>
          ))}
        </div>
      ) : (
        <div className="empty">
          <h3>Nenhum produto com esses filtros</h3>
          <button className="secondary" onClick={resetFilters}>
            Mostrar todos
          </button>
        </div>
      )}
      {limit < cards.length && (
        <div className="more">
          {home && !sort && !filtered ? (
            <a className="secondary" href={hrefFor("catalogo")}>
              Ver todos os produtos <ArrowRight size={18} />
            </a>
          ) : (
            <button className="secondary" onClick={() => setLimit(limit + 36)}>
              Mostrar mais · {Math.min(cards.length, limit).toLocaleString("pt-BR")} de{" "}
              {cards.length.toLocaleString("pt-BR")} <ChevronDown size={17} />
            </button>
          )}
        </div>
      )}
    </section>
  );
}

export function ProductPage({ p, zoom }: { p: Product; zoom: (src: string) => void }) {
  const { catalog, address } = useShop();
  const [cep, requestCep] = useState("");
  const quote = cep === address.cep ? cep : "";
  const reads = useVerified(canCheck(product(p.id) || p) ? [p.id] : [], quote);
  const rows = reads.result;
  const shippingFor = (o: Quote) =>
    (quote && rows.find((row) => row.url === o.url && row.price === o.price)?.shipping) || null;
  const relatedItems = similar(p, catalog);
  const fresh = p.offers.filter((o) => o.checkedAt && o.available);
  const deals = fresh.length ? fresh : p.offers;
  const featured = { ...p, offers: deals };
  const best = p.offers[0];
  const difference = p.cat === "delivery" ? null : priceSpread(deals);
  return (
    <>
      <Breadcrumb name={p.name} parent={p.cat} />
      <section className="product-detail">
        <Gallery p={p} rows={rows} zoom={zoom} />
        <div className="product-info">
          <div className="section-title">
            <span className="eyeline">{category(p.cat)?.name}</span>
            <Save p={p} />
          </div>
          <h1>{p.name}</h1>
          <p>{p.detail}</p>
          {(p.cat !== "delivery" || best) && <Price p={featured} />}
          {!fresh.length && p.cat !== "delivery" && <small>Preço de referência · estoque a confirmar</small>}
          {reads.busy && (
            <p className="loading-strip" role="status">
              Consultando a loja…
            </p>
          )}
          {reads.err && <p>{reads.err}</p>}
          {difference !== null && (
            <b className="saving">
              {difference
                ? "Economia potencial de " + money(difference) + " entre os preços"
                : "Mesmo preço nas fontes consultadas"}
            </b>
          )}
          {best && (
            <p className="note">
              Valores sem frete ou taxas. Confirme o preço e a disponibilidade na{" "}
              {p.cat === "delivery" ? "unidade" : "loja"}.
            </p>
          )}
          {p.cat === "delivery" ? (
            <>
              {" "}
              <DeliveryNotice hasOffers={!!best} />
              {best && <Meal key={address.cep || address.city} p={p} />}{" "}
            </>
          ) : (
            <Freight
              p={p}
              rows={rows}
              quote={quote}
              requestCep={(value) => {
                requestCep(value);
                if (value === quote) reads.refresh();
              }}
              waiting={reads.busy}
            />
          )}
          <div className="product-actions">
            <button className="primary" onClick={() => document.getElementById("where")?.scrollIntoView()}>
              Consultar lojas <ArrowRight size={18} />
            </button>
            <CompareButton p={p} />
          </div>
        </div>
      </section>
      {rows.some((o) => o.available === false) && (
        <p>
          Sem estoque na consulta ·{" "}
          {rows
            .filter((o) => o.available === false)
            .map((o) => o.store)
            .join(", ")}
        </p>
      )}
      {best && (
        <section className="block" id="where">
          <h2>{p.cat === "delivery" ? "Cardápios por unidade" : "Preços por loja"}</h2>
          <div className="live-group">
            {[...p.offers]
              .sort(
                (a, b) =>
                  Number(!!b.checkedAt) - Number(!!a.checkedAt) ||
                  (shippingFor(a) && shippingFor(b)
                    ? a.price + shippingFor(a)!.cost - (b.price + shippingFor(b)!.cost)
                    : a.price - b.price),
              )
              .map((o) => (
                <a className="offer" key={o.url + o.store} href={safeUrl(o.url)} {...outside}>
                  <span>
                    <b>{o.store}</b>
                    <small>{o.merchant ? "Vendido por " + o.merchant : o.note}</small>
                    <small>
                      {o.checkedAt && o.available
                        ? "Em estoque"
                        : p.cat === "delivery"
                          ? "Confirmar no aplicativo"
                          : "Estoque a confirmar"}
                      {o.rating ? " · ★ " + o.rating.toLocaleString("pt-BR") + "/5" : ""}
                    </small>
                    <small>{quoteDate(p, o)}</small>
                  </span>
                  <span>
                    {!!reduction(o) && (
                      <small>
                        Lista <s>{money(o.listPrice!)}</s> · −{reduction(o)}%
                      </small>
                    )}
                    <strong className={o === fresh[0] ? "saving" : undefined}>{money(o.price)}</strong>
                    {shippingFor(o) && (
                      <>
                        <small>
                          Frete {money(shippingFor(o)!.cost)} · {shippingFor(o)!.duration}
                        </small>
                        <b>Total {money(o.price + shippingFor(o)!.cost)}</b>
                      </>
                    )}
                    <small>{p.cat === "delivery" ? "Ver cardápio" : "Ir à loja"}</small>
                  </span>
                  <ArrowUpRight size={19} />
                </a>
              ))}
          </div>
          {p.offers.map(
            (o) =>
              o.sourceUrl && (
                <a className="link-action" key={o.sourceUrl} href={safeUrl(o.sourceUrl)} {...outside}>
                  Ver fonte do preço de {o.store} no ZIP3 <ArrowUpRight size={15} />
                </a>
              ),
          )}
        </section>
      )}
      <History p={p} stamp={rows[0]?.checkedAt} />

      <div id={best ? undefined : "where"}>
        <Offers
          barcode={productCode(p)}
          query={p.name.replaceAll(" · ", " ")}
          type={category(p.cat)?.api}
          related
        />
      </div>
      {relatedItems.length > 0 && (
        <Grid
          title={p.cat === "delivery" ? "Outros pratos" : "Similares em outras lojas"}
          items={relatedItems}
        />
      )}
    </>
  );
}

export function Comparison() {
  const { selected, compare, clear, catalog } = useShop();
  const list = selected.map((id) => catalog.find((p) => p.id === id)!);
  const [charges, setCharges] = useState<Record<string, string>>({});
  const shippingKey = (p: Product) => p.id + "|" + (p.offers[0]?.url ?? "");
  const total = (p: Product) => {
    const value = charges[shippingKey(p)];
    const fee = Number(value);
    if (!p.offers.length || !value || !Number.isFinite(fee) || fee < 0 || fee > 999999) return null;
    return (Math.round(amount(p) * 100) + Math.round(fee * 100)) / 100;
  };
  const ready =
    list.length > 1 && list.every((p) => p.cat !== "delivery") && list.every((p) => total(p) !== null);
  const lowest = ready ? Math.min(...list.map((p) => total(p)!)) : null;
  return (
    <>
      <Breadcrumb name="Comparar" />
      <div className="section-title">
        <h1>Comparar produtos</h1>
        {list.length > 0 && (
          <button className="link-action" onClick={clear}>
            <Trash2 size={16} />
            Limpar
          </button>
        )}
      </div>
      <p>
        Escolha até quatro itens. O cálculo usa o menor preço de cada produto. Informe o frete e as taxas da
        loja para simular o total. Se a entrega for gratuita, digite zero.
      </p>
      {!!list.length && (
        <div className="comparison" tabIndex={0} aria-label="Produtos lado a lado">
          {list.map((p) => (
            <article key={p.id} className="compare-col">
              <button className="icon remove" onClick={() => compare(p.id)} aria-label={"Remover " + p.name}>
                <X size={18} />
              </button>
              <a href={hrefFor("produto/" + p.id)}>
                <div className={"picture " + p.cat}>
                  <img onError={missingPhoto} referrerPolicy="no-referrer" src={p.photo} alt="" />
                </div>
                <h3>{p.name}</h3>
              </a>
              <p>{p.detail}</p>
              <PriceList p={p} />
              <label>
                Frete e taxas (R$)
                <input
                  type="number"
                  min="0"
                  max="999999"
                  step="0.01"
                  inputMode="decimal"
                  disabled={!p.offers.length}
                  value={charges[shippingKey(p)] ?? ""}
                  placeholder="A confirmar"
                  onChange={(e) => setCharges({ ...charges, [shippingKey(p)]: e.target.value })}
                />
              </label>
              <div className={ready && total(p) === lowest ? "estimate lowest" : "estimate"}>
                <small>{ready && total(p) === lowest ? "Menor total simulado" : "Total simulado"}</small>
                <b>{total(p) === null ? "—" : money(total(p)!)}</b>
              </div>
              <a className="secondary" href={hrefFor("produto/" + p.id)}>
                Ver detalhes
              </a>
            </article>
          ))}
        </div>
      )}
      {list.length < 4 && (
        <Grid
          key={selected.join(",")}
          items={catalog.filter((p) => !selected.includes(p.id) && (p.cat !== "delivery" || p.offers.length))}
          title={list.length ? "Adicionar à comparação" : "Escolha o primeiro produto"}
        />
      )}
    </>
  );
}
