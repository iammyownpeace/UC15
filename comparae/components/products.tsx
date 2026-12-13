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
  safeUrl,
  useShop,
  type Product,
} from "./catalog";
import { Offers } from "./live-offers";
import {History} from "./history";
import { PriceList } from "./price-list";
import { thumbnail } from "../js/showcases";
import { Room } from "./room";
import { quoteDate } from "./use-prices";

export function Categories() {
  return (
    <div className="categories">
      {categories.map(({ id, name, tint }) => (
        <a href={hrefFor("categoria/" + id)} key={id}>
          <span className="cat-icon" style={{ backgroundColor: tint }}>
            <img src={thumbnail(id)} width="68" height="68" alt="" />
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
        {p.offers.length > 1 ? "Menor preço" : "Preço"} · {quoteDate(p, p.offers[0])}
      </small>
      <strong>{money(amount(p))}</strong>
    </div>
  );
}
function Card({ p }: { p: Product }) {
  const href = hrefFor("produto/" + p.id);
  return (
    <article className="card">
      <Save p={p} />
      <a className="card-link" href={href} onPointerMove={tilt} onPointerLeave={reset}>
        <div className={"picture " + p.cat}>
          <img src={p.photo} loading="lazy" decoding="async" alt="" />
        </div>
        <div className="card-info">
          <small>{category(p.cat)?.name}</small>
          <h3>
            <ArrowRight size={17} aria-hidden="true" />
            {p.name}
          </h3>
        </div>
      </a>
      <PriceList p={p} />
      <div className="card-actions">
        <CompareButton p={p} />
        <a href={href} aria-label={"Ver detalhes de " + p.name}>
          Detalhes <ArrowRight size={16} />
        </a>
      </div>
    </article>
  );
}

export function Grid({
  items: supplied,
  title,
  home = false,
}: {
  items?: Product[];
  title: string;
  home?: boolean;
}) {
  const { catalog } = useShop();
  const items = supplied ?? catalog;
  const [limit, setLimit] = useState(home ? 8 : 12);
  const [sort, setSort] = useState("");
  const [cat, setCat] = useState("");
  const [cap, setCap] = useState("");
  const [open, setOpen] = useState(false);
  const [multiple, setMultiple] = useState(false);
  const choices = categories.filter((c) => items.some((p) => p.cat === c.id));
  const list = items.filter(
    (p) =>
      (!cat || p.cat === cat) &&
      (!multiple || p.offers.length > 1) &&
      (!cap || (p.offers.length && amount(p) <= Number(cap))),
  );
  if (sort === "low") list.sort((a, b) => (amount(a) ?? Infinity) - (amount(b) ?? Infinity));
  if (sort === "high") list.sort((a, b) => (amount(b) ?? -1) - (amount(a) ?? -1));
  if (sort === "name") list.sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  if (sort === "spread") list.sort((a, b) => (priceSpread(b.offers) ?? -1) - (priceSpread(a.offers) ?? -1));
  return (
    <section className="block">
      <div className="section-title grid-title">
        <h2>{title}</h2>
        <div className="options">
          <button className="secondary" aria-expanded={open} onClick={() => setOpen(!open)}>
            <SlidersHorizontal size={16} />
            Filtros{cap || cat || multiple ? " •" : ""}
          </button>
          <label className="sort-select">
            <select aria-label="Ordenar produtos" value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="">Relevância</option>
              <option value="low">Menor preço</option>
              <option value="high">Maior preço</option>
              <option value="spread">Maior diferença</option>
              <option value="name">Nome A–Z</option>
            </select>
            <ChevronDown size={16} />
          </label>
        </div>
      </div>
      {open && (
        <div className="filters">
          {choices.length > 1 && (
            <label>
              Categoria
              <select value={cat} onChange={(e) => setCat(e.target.value)}>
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
          <label className="multi-price">
            <input type="checkbox" checked={multiple} onChange={(e) => setMultiple(e.target.checked)} />
            Com dois ou mais preços
          </label>
          <button
            className="link-action"
            onClick={() => {
              setCap("");
              setCat("");
              setSort("");
              setMultiple(false);
            }}
          >
            Limpar filtros
          </button>
        </div>
      )}
      {list.length ? (
        <div className="grid-products">
          {list.slice(0, limit).map((p) => (
            <Card key={p.id} p={p} />
          ))}
        </div>
      ) : (
        <div className="empty">
          <h3>Nenhum produto com esses filtros</h3>
          <button
            className="secondary"
            onClick={() => {
              setCap("");
              setCat("");
              setMultiple(false);
            }}
          >
            Mostrar todos
          </button>
        </div>
      )}
      {limit < list.length && (
        <div className="more">
          {home && !sort && !cat && !cap && !multiple ? (
            <a className="secondary" href={hrefFor("catalogo")}>
              Ver todos os produtos <ArrowRight size={18} />
            </a>
          ) : (
            <button className="secondary" onClick={() => setLimit(limit + 12)}>
              Mostrar mais <ChevronDown size={17} />
            </button>
          )}
        </div>
      )}
    </section>
  );
}

export function ProductPage({ p, zoom }: { p: Product; zoom: () => void }) {
  const { catalog } = useShop();
  const best = p.offers[0];
  const difference = priceSpread(p.offers);
  return (
    <>
      <Breadcrumb name={p.name} parent={p.cat} />
      <section className="product-detail">
        <div className="gallery">
          <button
            className={"picture " + p.cat}
            aria-label="Ampliar foto"
            onClick={zoom}
            onPointerMove={tilt}
            onPointerLeave={reset}
          >
            <img src={p.photo} alt={p.name} />
            <ZoomIn size={23} />
          </button>
          {p.credit ? (
            <a href={safeUrl(p.credit)} {...outside}>
              Fonte da imagem <ArrowUpRight size={15} />
            </a>
          ) : (
            <small>Foto ilustrativa · Unsplash</small>
          )}
        </div>
        <div className="product-info">
          <div className="section-title">
            <span className="eyeline">{category(p.cat)?.name}</span>
            <Save p={p} />
          </div>
          <h1>{p.name}</h1>
          <p>{p.detail}</p>
          <Price p={p} />
          {difference !== null && (
            <b className="saving">
              {difference
                ? "Diferença de " + money(difference) + " entre os preços"
                : "Mesmo preço nas fontes consultadas"}
            </b>
          )}
          {best && (
            <p className="note">
              Valores sem frete ou taxas. Confirme o preço e a disponibilidade na{" "}
              {p.cat === "delivery" ? "unidade" : "loja"}.
            </p>
          )}
          <div className="product-actions">
            <button className="primary" onClick={() => document.getElementById("where")?.scrollIntoView()}>
              Consultar lojas <ArrowRight size={18} />
            </button>
            <CompareButton p={p} />
          </div>
        </div>
      </section>
      {best && (
        <section className="block" id="where">
          <h2>{p.cat === "delivery" ? "Cardápios por unidade" : "Preços por loja"}</h2>
          <div className="live-group">
            {p.offers.map((o) => (
              <a className="offer" key={o.url + o.store} href={safeUrl(o.url)} {...outside}>
                <span>
                  <b>{o.store}</b>
                  <small>{o.note}</small>
                  <small>{quoteDate(p, o)}</small>
                </span>
                <span>
                  <strong>{money(o.price)}</strong>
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
      <History p={p}/>
      {category(p.cat)?.product === p.id && <Room categoryId={p.cat} detail />}
      <div id={best ? undefined : "where"}>
        <Offers
          barcode={productCode(p)}
          query={p.name.replaceAll(" · ", " ")}
          type={category(p.cat)?.api}
          related
        />
      </div>
      {catalog.some((i) => i.cat === p.cat && i !== p) && (
        <Grid
          title="Na mesma categoria"
          items={catalog.filter((i) => i !== p && i.cat === p.cat).slice(0, 4)}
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
  const ready = list.length > 1 && list.every((p) => total(p) !== null);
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
                  <img src={p.photo} alt="" />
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
          items={catalog.filter((p) => !selected.includes(p.id))}
          title={list.length ? "Adicionar à comparação" : "Escolha o primeiro produto"}
        />
      )}
    </>
  );
}
