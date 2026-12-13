import {
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  ArrowUpRight,
  RotateCcw,
  RotateCw,
  MoveHorizontal,
} from "lucide-react";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { categories, category, money, outside, safeUrl, useShop } from "./catalog";
import { hrefFor } from "./router";
import { quoteDate } from "./use-prices";
import { poster } from "../js/showcases";
import "./room.css";

type View = { rotate: (angle: number) => void; reset: () => void; dispose: () => void };
type Room = { mount: (canvas: HTMLCanvasElement, categoryId: string) => View };
declare global {
  interface Window {
    ComparaeRoom?: Room;
  }
}
let loading: Promise<Room> | undefined;
function loadModel() {
  if (!loading)
    loading = new Promise<Room>((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "assets/casa.js";
      script.onload = () => (window.ComparaeRoom ? resolve(window.ComparaeRoom) : reject());
      script.onerror = () => {
        loading = undefined;
        reject();
      };
      document.head.append(script);
    });
  return loading;
}

function Scene({
  section,
  detail,
  home,
}: {
  section: (typeof categories)[number];
  detail: boolean;
  home: boolean;
}) {
  const { catalog } = useShop();
  const p = catalog.find((item) => item.id === section.product && item.cat === section.id);
  const quote = p?.offers[0];
  const canvas = useRef<HTMLCanvasElement>(null);
  const viewer = useRef<View | null>(null);
  const [ready, setReady] = useState(false);
  const drag = useRef<{ id: number; x: number } | null>(null);
  useEffect(() => {
    const surface = canvas.current;
    if (!surface) return;
    let active = true;
    if (!window.IntersectionObserver || !window.ResizeObserver || !window.WebGL2RenderingContext) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        loadModel()
          .then((model) => {
            if (!active) return;
            viewer.current = model.mount(surface, section.id);
            setReady(true);
          })
          .catch(() => {
            if (active) setReady(false);
          });
      },
      { rootMargin: "220px" },
    );
    observer.observe(surface);
    function lost() {
      setReady(false);
    }
    surface.addEventListener("webglcontextlost", lost);
    return () => {
      active = false;
      surface.removeEventListener("webglcontextlost", lost);
      observer.disconnect();
      viewer.current?.dispose();
      viewer.current = null;
    };
  }, [section.id]);
  if (!p) return null;
  const turn = (direction: number) => viewer.current?.rotate((Math.PI / 4) * direction);
  return (
    <section
      className="room"
      style={
        {
          "--coffee": section.ink,
          "--paper": section.tint,
          "--size": section.typeSize + "cqw",
        } as CSSProperties
      }
      aria-label={"Vitrine de " + section.name}
    >
      <div className="room-scene" data-ready={ready}>
        <div className="room-title" aria-hidden="true">
          {section.name.toLocaleLowerCase("pt-BR")}
          <span>.</span>
        </div>
        <picture>
          <source media="(max-width: 740px)" srcSet={poster(section.id, true)} />
          <img className="room-poster" loading="lazy" decoding="async" alt="" src={poster(section.id)} />
        </picture>
        <canvas
          ref={canvas}
          role="img"
          aria-label={"Modelo ilustrativo de " + p.name + " no centro da vitrine de " + section.name}
          onPointerDown={(e) => {
            if (!ready || e.button !== 0 || !e.isPrimary) return;
            drag.current = { id: e.pointerId, x: e.clientX };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            const point = drag.current;
            if (!point || point.id !== e.pointerId) return;
            viewer.current?.rotate(
              ((e.clientX - point.x) * Math.PI * 2) / Math.min(560, e.currentTarget.clientWidth),
            );
            point.x = e.clientX;
          }}
          onLostPointerCapture={() => {
            drag.current = null;
          }}
        />
        {ready && (
          <div
            className="room-dial"
            role="group"
            aria-label="Girar o produto central"
            onKeyDown={(e) => {
              if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
                e.preventDefault();
                turn(e.key === "ArrowLeft" ? -1 : 1);
              }
              if (e.key === "Home") {
                e.preventDefault();
                viewer.current?.reset();
              }
            }}
          >
            <button aria-label="Girar para a esquerda" onClick={() => turn(-1)}>
              <RotateCcw size={18} />
            </button>
            <button
              onClick={() => viewer.current?.reset()}
              title="Voltar à posição inicial"
              aria-label="Voltar à posição inicial"
            >
              360°
            </button>
            <button aria-label="Girar para a direita" onClick={() => turn(1)}>
              <RotateCw size={18} />
            </button>
          </div>
        )}
        {ready && (
          <span className="room-hint">
            <MoveHorizontal size={17} /> Arraste para girar
          </span>
        )}
      </div>
      <div className="room-info">
        <div>
          <h2>{detail ? p.name : <a href={hrefFor("produto/" + p.id)}>{p.name}</a>}</h2>
          <p>
            Modelo ilustrativo ·{" "}
            {section.id === "delivery" ? "preço do sanduíche avulso" : "confira os detalhes na loja"}
          </p>
        </div>
        {quote && (
          <a className="room-price" href={safeUrl(quote.url)} {...outside}>
            <strong>
              {money(quote.price)} <ArrowUpRight size={18} />
            </strong>
            <small>
              {[quote.store, quote.condition?.split(" · ")[0], quoteDate(p, quote)]
                .filter(Boolean)
                .join(" · ")}
            </small>
          </a>
        )}
        <a className="primary" href={hrefFor(detail || home ? "categoria/" + section.id : "produto/" + p.id)}>
          {detail || home ? "Ver categoria" : "Ver produto"} <ArrowRight size={17} />
        </a>
      </div>
    </section>
  );
}

export function Room({ categoryId, detail = false }: { categoryId?: string; detail?: boolean }) {
  const [current, setCurrent] = useState("casa");
  const section = category(categoryId ?? current);
  if (!section) return null;
  const index = categories.indexOf(section);
  const home = !categoryId;
  const control = (step: number) => {
    const dest = categories[(index + step + categories.length) % categories.length];
    const title = (step > 0 ? "Próxima categoria, " : "Categoria anterior, ") + dest.name;
    const arrow = step > 0 ? <ChevronRight size={20} /> : <ChevronLeft size={20} />;
    return home ? (
      <button aria-label={title} title={dest.name} onClick={() => setCurrent(dest.id)}>
        {arrow}
      </button>
    ) : (
      <a aria-label={title} title={dest.name} href={hrefFor("categoria/" + dest.id)}>
        {arrow}
      </a>
    );
  };
  return (
    <div className={home || detail ? "showcase block" : "showcase"}>
      {!detail && (
        <div className="section-title showcase-heading">
          {home ? <h2>Vitrines em 3D</h2> : <h1>{section.name}</h1>}
          <nav className="showcase-nav" aria-label="Trocar de categoria">
            <span aria-live="polite" aria-atomic="true">
              <span className="showcase-name">{section.name} </span>
              {String(index + 1).padStart(2, "0")} / {categories.length}
            </span>
            {control(-1)}
            {control(1)}
          </nav>
        </div>
      )}
      <Scene key={section.id} section={section} detail={detail} home={home} />
    </div>
  );
}
