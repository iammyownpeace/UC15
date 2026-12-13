import { alternatives, profile, curated } from "../js/selection";
import { useState, useMemo, useEffect } from "react";
import { ArrowUpRight, Check, RefreshCw, Store, ZoomIn, Truck } from "lucide-react";
import { money, productCode, clean, outside, safeUrl, useShop, type Product, type Quote } from "./catalog";
import { description, merchants } from "./merchants";
import { hrefFor } from "./router";
import { quoteDate } from "./use-prices";
import "./market.css";
export type Result = Omit<Quote, "price"> & { id: string; price: number | null };
export const canCheck = (p: Product) =>
  /^(gtin-|cea-)/.test(p.id) || p.offers.some((o) => o.checkedAt || o.sellerId || "seller" in o);
export function reduction(o: { listPrice?: number | null; originalPrice?: number; price: number }) {
  const list = o.listPrice || o.originalPrice;
  return list && list > o.price ? Math.floor(100 * (1 - o.price / list) + 1e-8) : 0;
}
export const maxReduction = (p: Product) => Math.max(0, ...p.offers.map(reduction));
const brands: Record<string, string> = {
  "iphone-16": "Apple",
  jbl: "JBL",
  ps5: "Sony",
  duramo: "adidas",
  "galaxy-a56": "Samsung",
  "air-fryer": "Philips Walita",
  "lg-tv": "LG",
  malbec: "O Boticário",
  thinkbook: "Lenovo",
  xbox: "Microsoft",
  cerave: "CeraVe",
  "tab-a9": "Samsung",
  granplus: "GranPlus",
  pampers: "Pampers",
  hering: "Hering",
  karsten: "Karsten",
  organizador: "Plasútil",
  camera: "Canon",
  watch: "Mondaine",
};
export const brandOf = (p: Product) =>
  p.brand ||
  p.offers.find((o) => o.brand)?.brand ||
  brands[p.id] ||
  (p.cat === "delivery" || (p.id.startsWith("gtin-") && !p.detail.startsWith("GTIN "))
    ? p.detail.split(" · ")[0]
    : "");
export function useVerified(ids: string[], cep = "") {
  const key = ids.join("|");
  const [revision, reload] = useState(0),
    [result, save] = useState<Result[]>([]),
    [busy, loading] = useState(false),
    [err, error] = useState("");
  useEffect(() => {
    save([]);
    error("");
    if (!key || location.protocol === "file:") {
      loading(false);
      return;
    }
    let current = true,
      pending = false;
    const ctrl = new AbortController();
    async function run() {
      if (document.hidden || pending) return;
      pending = true;
      loading(true);
      try {
        const res = await fetch("/api/item", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          cache: "no-store",
          signal: AbortSignal.any([ctrl.signal, AbortSignal.timeout(16000)]),
          body: JSON.stringify({ ids: key.split("|"), cep }),
        });
        if (!res.ok) throw Error();
        const { results } = await res.json();
        if (!current) return;
        if (!Array.isArray(results) || !results.length) throw Error();
        save(results);
        error("");
        window.dispatchEvent(
          new CustomEvent("comparae:prices", { detail: results.map(({ shipping, ...row }: any) => row) }),
        );
      } catch {
        if (current) error("Nenhuma leitura nova. Veja a data de cada preço.");
      } finally {
        pending = false;
        if (current) loading(false);
      }
    }
    void run();
    const timer = window.setInterval(run, 900000);
    return () => {
      current = false;
      ctrl.abort();
      clearInterval(timer);
    };
  }, [key, cep, revision]);
  return { result, busy, err, refresh: () => reload((v) => v + 1) };
}
export function StoreShelf({
  section,
  items,
  store,
  choose,
}: {
  section: string;
  items: Product[];
  store: string;
  choose: (value: string) => void;
}) {
  const food = section === "delivery";
  const [expanded, expand] = useState(false);
  const all = merchants(section);
  const counts = new Map<string, number>();
  for (const p of items) {
    const labels = food ? [brandOf(p)] : p.offers.map((o) => o.store);
    for (const name of labels) counts.set(name, (counts.get(name) || 0) + 1);
  }
  const comparisonCount = new Map<string, number>();
  for (const p of items)
    if (p.offers.length > 1)
      for (const o of p.offers) comparisonCount.set(o.store, (comparisonCount.get(o.store) || 0) + 1);
  const coverage = (name: string) =>
    food ? 0 : (comparisonCount.get(name) || 0) >= 6 ? 2 : (counts.get(name) || 0) >= 6 ? 1 : 0;
  const order = (curated as Record<string, string[]>)[section] || [];
  const weight = (store: string) => (order.includes(store) ? order.indexOf(store) : order.length);
  const names = [...counts.keys()].sort(
    (a, b) =>
      coverage(b) - coverage(a) ||
      weight(a) - weight(b) ||
      Number(all.includes(b)) - Number(all.includes(a)) ||
      a.localeCompare(b, "pt-BR"),
  );

  if (food && names.length < 2) return null;
  return (
    <section className="merchant-block">
      {!food && <p>{description(section)}</p>}
      <div className="section-title">
        <h2>{food ? "Restaurantes" : "Lojas selecionadas"}</h2>
        <small>{food ? "Filtre por rede" : "Filtre por loja"}</small>
      </div>
      <div className={"merchant-rail" + (expanded ? " expanded" : "")}>
        {[
          "",
          ...names.filter((n) => expanded || n === store || food || names.length < 4 || coverage(n) > 0),
        ].map((n) => (
          <button key={n} aria-pressed={n === store} onClick={() => choose(n === store ? "" : n)}>
            <span className="shop-mark">
              {!n ? (
                <Store size={19} />
              ) : n === "C&A" ? (
                "C&A"
              ) : (
                n
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((word) => word[0])
                  .join("")
                  .toUpperCase()
              )}
            </span>
            <span>
              <b>{n || (food ? "Todos" : "Todas")}</b>
              <small>
                {(n ? counts.get(n)! : items.length).toLocaleString("pt-BR")}{" "}
                {food
                  ? counts.get(n) === 1
                    ? "prato"
                    : "pratos"
                  : counts.get(n) === 1
                    ? "produto"
                    : "produtos"}
              </small>
            </span>
            {n === store && <Check size={17} />}
          </button>
        ))}
      </div>
      {names.length > 3 && (
        <button
          className="link-action merchant-toggle"
          aria-expanded={expanded}
          onClick={() => expand(!expanded)}
        >
          {expanded ? "Recolher" : food ? "Ver todas as redes" : "Ver todas as lojas"}
        </button>
      )}
      {["roupas", "calcados"].includes(section) && (
        <p className="merchant-disclosure">
          Lojas oficiais e redes especializadas. Artwalk e Authentic Feet pertencem ao Grupo Afeet.
        </p>
      )}
    </section>
  );
}
export function Verified({ items, store }: { items: Product[]; store: string }) {
  const pick = useMemo(() => {
    const seen = new Set();
    const candidates = items.filter(
      (p) => canCheck(p) && p.offers.length > 1 && p.offers.some((o) => !store || o.store === store),
    );
    candidates.sort((a, b) => b.offers.length - a.offers.length || maxReduction(b) - maxReduction(a));
    return candidates
      .filter((p) => {
        const key = profile(p).shape;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .slice(0, 4);
  }, [store]);
  const { result, busy, err, refresh } = useVerified(pick.map((p) => p.id));
  const hits = pick
    .flatMap((p) => {
      const rows = result
        .filter((o) => o.id === p.id && o.price && o.available && p.offers.some((q) => q.url === o.url))
        .sort((a, b) => a.price! - b.price!);
      return rows.length >= 2 && (!store || rows.some((o) => o.store === store))
        ? [{ p, offer: rows[0] as Quote, other: rows[1] as Quote }]
        : [];
    })
    .sort((a, b) => reduction(b.offer) - reduction(a.offer) || a.offer.price - b.offer.price);
  if (!pick.length || location.protocol === "file:" || (!busy && !hits.length)) return null;
  return (
    <section className="verified">
      <div className="section-title">
        <h2>Comparações verificadas</h2>
        <button className="link-action" disabled={busy} onClick={refresh}>
          <RefreshCw size={15} />
          Atualizar
        </button>
      </div>
      <p role="status">
        {busy
          ? "Conferindo estoque e preço…"
          : err ||
            (!hits.length
              ? "Sem ofertas confirmadas agora."
              : "Menores preços consultados para esta seleção, sem frete. Desconto sobre o preço de lista.")}
      </p>
      <div className="deal-rail">
        {busy && !hits.length
          ? pick.map((p) => <i key={p.id} className="loading-strip" />)
          : hits.map(({ p, offer, other }) => (
              <a key={p.id} href={hrefFor("produto/" + p.id)}>
                <img src={p.photo} loading="lazy" alt="" />
                <span>
                  <small>{offer.store}</small>
                  <b>{p.name}</b>
                  <strong>
                    {money(offer.price)} {!!reduction(offer) && <em>−{reduction(offer)}%</em>}
                  </strong>
                  <small>
                    {other.store} · {money(other.price)}
                  </small>
                  <small>{quoteDate(p, offer)}</small>
                </span>
              </a>
            ))}
      </div>
    </section>
  );
}
export function Gallery({ p, rows, zoom }: { p: Product; rows: Result[]; zoom: (url: string) => void }) {
  const normalized = (url: string) => url.split("?")[0].replace(/-\d+-\d+\//, "/");
  const all = new Map<string, { src: string; credit?: string }>();
  all.set(normalized(p.photo), { src: p.photo, credit: p.credit });
  for (const o of rows)
    for (const url of o.photos || [])
      if (safeUrl(url) && o.url === rows.find((x) => x.photos?.length)?.url)
        all.set(normalized(url), { src: url, credit: o.url });
  const [selection, select] = useState(""),
    [failed, fail] = useState<string[]>([]);
  const images = [...all.values()].filter((v) => !failed.includes(v.src)),
    active = images.find((v) => v.src === selection) || images[0];
  const fields = rows.find((o) => o.fields)?.fields || {};
  const details = rows.find((o) => o.price);
  const code = productCode(p);
  const specs: Record<string, string> = {};
  if (brandOf(p)) specs.Marca = brandOf(p)!;
  const size = profile(p).size;
  if (size) specs.Tamanho = size.toUpperCase();
  if (code) specs[p.cat === "livros" ? "ISBN-13" : "GTIN"] = p.cat === "livros" ? code.slice(-13) : code;
  if (details?.model) specs.Modelo = details.model;
  if (details?.mpn) specs["Código do fabricante"] = details.mpn;
  Object.assign(specs, fields);
  return (
    <div className="gallery">
      <button
        disabled={!active}
        className={"picture " + p.cat}
        aria-label="Ampliar foto"
        onClick={() => zoom(active.src)}
      >
        {active ? (
          <>
            <img
              src={active.src}
              alt={p.name}
              referrerPolicy="no-referrer"
              onError={() => fail((a) => [...a, active.src])}
            />
            <ZoomIn size={23} />
          </>
        ) : (
          <span>Foto indisponível</span>
        )}
      </button>
      {images.length > 1 && (
        <div className="thumb-row">
          {images.map((pic, i) => (
            <button
              key={pic.src}
              aria-label={"Ver foto " + (i + 1)}
              aria-pressed={active === pic}
              onClick={() => select(pic.src)}
            >
              <img
                loading="lazy"
                referrerPolicy="no-referrer"
                alt=""
                src={pic.src}
                onError={() => fail((a) => [...a, pic.src])}
              />
            </button>
          ))}
        </div>
      )}
      {active?.credit ? (
        <a href={safeUrl(active.credit)} {...outside}>
          Fonte da imagem <ArrowUpRight size={15} />
        </a>
      ) : (
        active && <small>Foto ilustrativa</small>
      )}
      {!!Object.keys(specs).length && (
        <details className="specs" open>
          <summary>Especificações</summary>
          <dl>
            {Object.entries(specs).map(([k, v]) => (
              <div key={k}>
                <dt>{p.cat === "delivery" && k === "Marca" ? "Rede" : k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </details>
      )}
    </div>
  );
}
export function Freight({
  p,
  rows,
  quote,
  requestCep,
  waiting,
}: {
  p: Product;
  rows: Result[];
  quote: string;
  requestCep: (cep: string) => void;
  waiting: boolean;
}) {
  const { address, changeAddress } = useShop();
  if (!canCheck(p) || location.protocol === "file:") return null;
  const priced = rows
    .filter((o) => o.shipping && o.price && o.available)
    .map((o) => ({ ...o, total: (Math.round(o.price! * 100) + Math.round(o.shipping!.cost * 100)) / 100 }))
    .sort((a, b) => a.total - b.total);
  const complete = priced.length === p.offers.length;
  return (
    <div className="freight">
      <div>
        <Truck size={20} />
        <b>{address.city || "Entrega"}</b>
        <button className="link-action" onClick={changeAddress}>
          {address.cep ? "Trocar CEP" : "Informar CEP"}
        </button>
      </div>
      {address.cep && (
        <>
          <p>Ao calcular, seu CEP é enviado às lojas consultadas para simular a entrega de uma unidade.</p>
          <button className="secondary" disabled={waiting} onClick={() => requestCep(address.cep)}>
            Calcular frete
          </button>
        </>
      )}
      {quote && !waiting && (
        <p role="status">
          {priced.length
            ? (complete ? "Menor total com frete" : "Menor total entre as cotações disponíveis") +
              " · " +
              priced[0].store +
              " · " +
              money(priced[0].total) +
              (priced.length > 1
                ? " · Economia de até " + money(priced[priced.length - 1].total - priced[0].total)
                : "")
            : "Sem cotação para este CEP. Confirme a entrega na loja."}
        </p>
      )}
    </div>
  );
}
export function Meal({ p }: { p: Product }) {
  const { address, changeAddress } = useShop();
  const [branch, set] = useState(p.offers[0]?.url),
    [fee, charge] = useState(""),
    [coupon, discount] = useState("");
  const offer = p.offers.find((o) => o.url === branch);
  if (!offer) return null;
  const total =
    Math.round(offer.price * 100) + Math.round(Number(fee) * 100) - Math.round(Number(coupon) * 100);
  const ok =
    fee !== "" &&
    Number(fee) >= 0 &&
    Number(coupon) >= 0 &&
    Number(coupon) <= offer.price &&
    Number.isSafeInteger(total);

  return (
    <div className="panel meal">
      <div className="section-title">
        <h2>Simular pedido</h2>
        <button className="link-action" onClick={changeAddress}>
          {address.city || "Informar CEP"}
        </button>
      </div>
      <p>{p.detail} · 1 porção. Confirme o raio de entrega e o cupom no aplicativo.</p>
      <label>
        Unidade
        <select
          value={branch}
          onChange={(e) => {
            set(e.target.value);
            charge("");
            discount("");
          }}
        >
          {p.offers.map((o) => (
            <option key={o.url} value={o.url}>
              {o.store} · {money(o.price)}
            </option>
          ))}
        </select>
      </label>
      <div className="field-row">
        <label>
          Entrega e taxas (R$)
          <input type="number" step=".01" min="0" value={fee} onChange={(e) => charge(e.target.value)} />
        </label>
        <label>
          Desconto aceito no app (R$)
          <input
            type="number"
            min="0"
            step=".01"
            max={offer.price}
            value={coupon}
            onChange={(e) => discount(e.target.value)}
          />
        </label>
      </div>
      <b aria-live="polite">
        {ok ? "Total simulado · " + money(total / 100) : "Informe as taxas, inclusive zero se for grátis."}
      </b>
    </div>
  );
}
export function similar(p: Product, catalog: Product[]): Product[] {
  if (p.cat === "delivery")
    return catalog.filter((x) => x.cat === "delivery" && x.offers.length && x.id !== p.id).slice(0, 4);
  return alternatives(p, catalog, 8).map(({ p, offer }: { p: Product; offer: Quote }) => ({
    ...p,
    offers: [offer],
  }));
}
