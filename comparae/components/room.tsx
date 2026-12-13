import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState, useRef, type CSSProperties } from "react";
import { categories, category, useShop, type Product } from "./catalog";
import { PriceList } from "./price-list";
import { hrefFor } from "./router";
import { profile } from "../js/selection";
import "./room.css";

// The perspective carousel moves complete product photographs, retaining real proportions.
function Showcase({ section, items }: { section: (typeof categories)[number]; items: Product[] }) {
  const [current, show] = useState(0);
  const drag = useRef<{ x: number; y: number; id: number } | null>(null);
  const n = items.length;
  const index = current % n;
  const p = items[index];
  if (!p) return null;
  const step = (offset: number) => show((i) => (i + offset + n) % n);
  return (
    <section
      className={"photo-display " + section.id}
      aria-label={"Destaques de " + section.name}
      style={{ "--paper": section.tint, "--coffee": section.ink } as CSSProperties}
    >
      <div
        className="photo-stage"
        role="group"
        tabIndex={n > 1 ? 0 : -1}
        aria-label="Galeria de produtos"
        onKeyDown={(e) => {
          if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
            e.preventDefault();
            step(e.key === "ArrowRight" ? 1 : -1);
          }
        }}
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0 || n < 2 || (e.target as Element).closest("button")) return;
          drag.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerCancel={() => (drag.current = null)}
        onPointerUp={(e) => {
          const point = drag.current;
          drag.current = null;
          if (!point || point.id !== e.pointerId) return;
          const dx = e.clientX - point.x;
          if (Math.abs(dx) > 35 && Math.abs(dx) > Math.abs(e.clientY - point.y)) step(dx < 0 ? 1 : -1);
        }}
      >
        <div className="photo-orbit">
          {items.map((item, i) => {
            const position = (i - index + n) % n;
            const offset = position > n / 2 ? position - n : position;
            return (
              <div
                className="photo-face"
                key={item.id}
                data-active={!offset}
                aria-hidden={!!offset}
                style={{ "--slot": offset } as CSSProperties}
              >
                <img
                  src={item.id === section.product ? section.photo : item.photo}
                  alt={item.name}
                  draggable={false}
                  referrerPolicy="no-referrer"
                  loading={offset ? "lazy" : "eager"}
                  onError={(e) => {
                    e.currentTarget.src = "assets/unavailable.svg";
                  }}
                />
              </div>
            );
          })}
        </div>
        {n > 1 && (
          <div className="photo-controls">
            <button aria-label="Produto anterior" onClick={() => step(-1)}>
              <ChevronLeft />
            </button>
            <div aria-hidden="true">
              {items.map((item, i) => (
                <i key={item.id} className={i === index ? "chosen" : ""} />
              ))}
            </div>
            <button aria-label="Próximo produto" onClick={() => step(1)}>
              <ChevronRight />
            </button>
          </div>
        )}
      </div>
      <div className="photo-spec" aria-live="polite">
        <span className="eyeline">
          {p.cat === "delivery"
            ? p.detail.split(" · ")[0]
            : p.offers.length > 1
              ? "Compare nas lojas"
              : "Em destaque"}
        </span>
        <h2>
          <a href={hrefFor("produto/" + p.id)}>{p.name}</a>
        </h2>
        <PriceList p={p} />
        <a className="link-action" href={hrefFor("produto/" + p.id)}>
          Ver detalhes
        </a>
      </div>
    </section>
  );
}

export function Room({ categoryId }: { categoryId: string }) {
  const { catalog, address } = useShop();
  const section = category(categoryId);
  if (!section) return null;
  const index = categories.indexOf(section);
  const control = (step: number) => {
    const dest = categories[(index + step + categories.length) % categories.length];
    return (
      <a
        aria-label={(step < 0 ? "Categoria anterior, " : "Próxima categoria, ") + dest.name}
        title={dest.name}
        href={hrefFor("categoria/" + dest.id)}
      >
        {step < 0 ? <ChevronLeft size={20} /> : <ChevronRight size={20} />}
      </a>
    );
  };
  const products = catalog.filter((p) => p.cat === categoryId && p.offers.length);
  const seen = new Set<string>();
  const score = (p: Product) =>
    Number(p.offers.length > 1 && p.offers.some((o) => o.price > p.offers[0].price)) * 6 +
    Number(p.id === section.product) * 3 +
    Number(p.offers.length > 1) * 10 +
    Math.min(4, p.offers.length) +
    Number(p.photo.startsWith("assets/")) * 2;
  const items = products
    .sort((a, b) => score(b) - score(a))
    .filter((p) => {
      const { shape } = profile(p);
      if (seen.size >= 5 || seen.has(shape)) return false;
      seen.add(shape);
      return true;
    });
  return (
    <div className="showcase">
      <div className="section-title showcase-heading">
        <h1>{section.name}</h1>
        <nav className="showcase-nav" aria-label="Trocar de categoria">
          {control(-1)}
          {control(1)}
        </nav>
      </div>
      {!!items.length && categoryId !== "delivery" && <Showcase section={section} items={items} />}
      {categoryId === "delivery" && !address.city && (
        <div className="food-photo" aria-hidden>
          <img src={section.photo} alt="" />
        </div>
      )}
    </div>
  );
}
