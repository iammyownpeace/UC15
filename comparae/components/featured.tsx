import { hrefFor } from "./router";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { useShop } from "./catalog";
import { PriceList } from "./price-list";
import { reset, tilt } from "./products";
import "./featured.css";

// Project a ribbon of points in perspective. Keep the price labels on a separate, stationary plane.
function PriceWave() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const stage = canvas.parentElement!;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let width = 1,
      height = 1,
      frame = 0,
      last = 0,
      clock = 0,
      visible = true;
    let x = 0.3,
      y = 0.5,
      tx = x,
      ty = y;
    let burst = -10,
      origin = 0.3;

    function paint() {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);
      const columns = width < 440 ? 66 : 100;
      const rows = width < 440 ? 23 : 32;
      const age = clock - burst;
      const power = age < 1.5 ? (1 - age / 1.5) ** 2 : 0;
      for (let j = 0; j < rows; j++) {
        const z = j / (rows - 1);
        const perspective = 1 / (1.6 - z * 0.76);
        const phase = clock * 0.65 + z * 2.3;
        const curve = new Path2D();
        ctx.beginPath();
        for (let i = 0; i <= columns; i++) {
          const u = (i / columns - 0.5) * 1.86;
          const px = 0.47 + u * perspective;
          const offset = px - x;
          const wave = Math.sin(u * 5.4 + phase) * 0.16 + Math.cos(u * 2.8 - z * 2 + clock * 0.46) * 0.13;
          const ripple = power * Math.sin(24 * Math.abs(px - origin) - age * 14 + z * 4) * 0.16;
          const pull = (y - 0.5) * 0.62 * Math.exp(-offset * offset * 16);
          const sx = px * width;
          const sy = height * (0.55 + perspective * (wave + pull + ripple + (z - 0.48) * 0.48));
          if (i === 0) curve.moveTo(sx, sy);
          else curve.lineTo(sx, sy);
          const size = 0.55 + perspective * perspective;
          ctx.rect(sx, sy, size, size);
        }
        ctx.fillStyle = "rgba(222,224,255," + (0.22 + z * 0.58) + ")";
        ctx.fill();
        ctx.lineWidth = 0.6;
        ctx.strokeStyle = "rgba(188,193,255," + (0.09 + z * 0.2) + ")";
        ctx.stroke(curve);
      }
    }
    function tick(now: number) {
      frame = 0;
      if (!visible || document.hidden || reduced.matches) return;
      if (now - last >= 1000 / (width < 440 ? 21 : 32)) {
        const dt = Math.min(0.07, (now - last) / 1000);
        last = now;
        clock += dt;
        x += (tx - x) * (1 - Math.exp(-8 * dt));
        y += (ty - y) * (1 - Math.exp(-8 * dt));
        paint();
      }
      frame = requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(frame);
      frame = 0;
      if (!visible || document.hidden) return;
      if (reduced.matches) {
        clock = 0;
        burst = -10;
        x = 0.3;
        y = 0.5;
        paint();
      } else {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    }
    function resize() {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx!.setTransform(ratio, 0, 0, ratio, 0, 0);
      paint();
    }
    function move(e: PointerEvent) {
      if (reduced.matches) return;
      const rect = stage.getBoundingClientRect();
      tx = (e.clientX - rect.left) / rect.width;
      ty = (e.clientY - rect.top) / rect.height;
    }
    function leave() {
      tx = 0.3;
      ty = 0.5;
    }
    function pulse(e: MouseEvent) {
      if (reduced.matches) return;
      burst = clock;
      origin = e.detail ? (e.clientX - stage.getBoundingClientRect().left) / width : 0.3;
    }
    const intersection =
      window.IntersectionObserver &&
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        sync();
      });
    intersection?.observe(stage);
    const observer = window.ResizeObserver && new ResizeObserver(resize);
    observer?.observe(stage);
    resize();
    sync();
    stage.addEventListener("pointermove", move);
    stage.addEventListener("pointerleave", leave);
    stage.addEventListener("click", pulse);
    document.addEventListener("visibilitychange", sync);
    reduced.addEventListener("change", sync);
    return () => {
      cancelAnimationFrame(frame);
      intersection?.disconnect();
      observer?.disconnect();
      stage.removeEventListener("pointermove", move);
      stage.removeEventListener("pointerleave", leave);
      stage.removeEventListener("click", pulse);
      document.removeEventListener("visibilitychange", sync);
      reduced.removeEventListener("change", sync);
    };
  }, []);
  return <canvas className="price-wave" ref={ref} aria-hidden="true" />;
}

export function Featured() {
  const { catalog } = useShop();
  const slides = ["iphone-16", "jbl", "granplus"].map((id) => catalog.find((p) => p.id === id)!);
  const [index, setIndex] = useState(0);
  const p = slides[index];
  const step = (direction: number) =>
    setIndex((current) => (current + direction + slides.length) % slides.length);
  return (
    <section
      className={"featured stage-" + p.id}
      aria-label="Comparações em destaque"
      aria-roledescription="carrossel"
      onPointerMove={tilt}
      onPointerLeave={reset}
    >
      <PriceWave />
      <div
        className="stage-controls"
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault();
            step(event.key === "ArrowLeft" ? -1 : 1);
          }
        }}
      >
        <span className="stage-count">
          0{index + 1} <i /> 0{slides.length}
        </span>
        <button aria-label="Produto anterior" onClick={() => step(-1)}>
          <ArrowLeft size={19} />
        </button>
        <button aria-label="Próximo produto" onClick={() => step(1)}>
          <ArrowRight size={19} />
        </button>
      </div>
      <div className="stage-stack" aria-live="polite" aria-atomic="true">
        {slides.map((item) => (
          <div key={item.id} className="stage-item" aria-hidden={item !== p}>
            <div className="stage-shot">
              <a href={hrefFor("produto/" + item.id)} aria-label={"Ver " + item.name}>
                <img src={item.photo} alt="" draggable={false} fetchPriority={item === p ? "high" : "low"} />
              </a>
            </div>
            <div className="stage-data">
              <h2>
                <a href={hrefFor("produto/" + item.id)}>
                  {item.name.split(" · ")[0]} <ArrowUpRight size={18} />
                </a>
              </h2>
              <span className="stage-detail">{item.detail}</span>
              <PriceList p={item} />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
