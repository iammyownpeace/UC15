"use client";

// Component ported from https://codepen.io/JuanFuentes/full/rgXKGQ
import { useEffect, useLayoutEffect, useRef, useState } from "react";

import "./text-pressure.css";

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

const RIPPLE_LIFE = 1.3;
const MAX_RIPPLES = 6;
const WAVE_PERIOD = 3.2;
const PULSE_PERIOD = 2.8;
const PULSE_DEPTH = 0.42;

const dist = (a, b) => {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return Math.sqrt(dx * dx + dy * dy);
};

const clamp01 = (value) => Math.min(1, Math.max(0, value));

const getIdlePressure = (mode, position, clock, spread) => {
  if (mode === "wave") {
    const crest = 0.5 + 0.5 * Math.cos(Math.PI * 2 * (position / spread - clock / WAVE_PERIOD));
    return crest * crest;
  }
  if (mode === "pulse") {
    const lag = Math.abs(position - 0.5) * 0.4;
    const breath = 0.5 - 0.5 * Math.cos(Math.PI * 2 * (clock / PULSE_PERIOD - lag));
    return PULSE_DEPTH * breath * breath * (3 - 2 * breath);
  }
  return 0;
};

const getRipplePressure = (ripples, point, now, span) => {
  const band = Math.max(span * 0.14, 32);
  let total = 0;
  for (const ripple of ripples) {
    const age = (now - ripple.start) / 1000;
    if (age <= 0 || age >= RIPPLE_LIFE) continue;
    const offset = (dist(ripple, point) - age * span * 1.25) / band;
    if (offset <= -1 || offset >= 1) continue;
    const fade = 1 - age / RIPPLE_LIFE;
    const swell = (1 - offset * offset) ** 2 * fade * fade * Math.min(1, age / 0.06);
    total = 1 - (1 - total) * (1 - swell);
  }
  return total;
};

const TextPressure = ({
  text = "Compressa",
  fontFamily = "Roboto Flex",
  inline = false,

  width = true,
  weight = true,
  italic = true,
  alpha = false,

  flex = true,
  stroke = false,
  scale = false,

  radius = 0.5,
  smoothing = 0.5,

  idle = "none",
  idleSpeed = 1,
  clickRipple = true,

  textColor = "currentColor",
  pressureColor = "",
  strokeColor = "#FF0000",
  strokeWidth = 3,
  className = "",

  minFontSize = 24,
}) => {
  const containerRef = useRef(null);
  const titleRef = useRef(null);
  const spansRef = useRef([]);
  const wakeRef = useRef(null);
  const visibleRef = useRef(true);
  const ripplesRef = useRef([]);
  const optionsRef = useRef({
    width,
    weight,
    italic,
    alpha,
    radius,
    smoothing,
    idle,
    idleSpeed,
    clickRipple,
    textColor,
    pressureColor,
  });

  const mouseRef = useRef({ x: 0, y: 0 });
  const cursorRef = useRef({ x: 0, y: 0, seen: false });

  const [fontSize, setFontSize] = useState(minFontSize);
  const [scaleY, setScaleY] = useState(1);

  const chars = Array.from(text);

  useEffect(() => {
    optionsRef.current = {
      width,
      weight,
      italic,
      alpha,
      radius,
      smoothing,
      idle,
      idleSpeed,
      clickRipple,
      textColor,
      pressureColor,
    };
    wakeRef.current?.();
  }, [
    width,
    weight,
    italic,
    alpha,
    radius,
    smoothing,
    idle,
    idleSpeed,
    clickRipple,
    textColor,
    pressureColor,
  ]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const cursor = cursorRef.current;
    const wake = () => wakeRef.current?.();
    const track = (e) => {
      if (!e.isPrimary) return;
      if (!cursor.seen) {
        mouseRef.current.x = e.clientX;
        mouseRef.current.y = e.clientY;
      }
      cursor.x = e.clientX;
      cursor.y = e.clientY;
      cursor.seen = true;
      wake();
    };
    const leave = () => {
      cursor.seen = false;
      wake();
    };
    const press = (e) => {
      if (!e.isPrimary || e.button !== 0) return;
      track(e);
      if (!optionsRef.current.clickRipple) return;
      const ripples = ripplesRef.current;
      ripples.push({ x: e.clientX, y: e.clientY, start: performance.now() });
      if (ripples.length > MAX_RIPPLES) ripples.shift();
      wake();
    };
    const release = (e) => {
      if (e.pointerType !== "mouse") leave();
    };

    container.addEventListener("pointermove", track);
    container.addEventListener("pointerenter", track);
    container.addEventListener("pointerdown", press);
    container.addEventListener("pointerup", release);
    container.addEventListener("pointerleave", leave);
    container.addEventListener("pointercancel", leave);
    document.fonts?.addEventListener("loadingdone", wake);
    const observer =
      window.IntersectionObserver &&
      new IntersectionObserver(([entry]) => {
        visibleRef.current = entry.isIntersecting;
        if (entry.isIntersecting) wake();
        else leave();
      });
    observer?.observe(container);

    return () => {
      container.removeEventListener("pointermove", track);
      container.removeEventListener("pointerenter", track);
      container.removeEventListener("pointerdown", press);
      container.removeEventListener("pointerup", release);
      container.removeEventListener("pointerleave", leave);
      container.removeEventListener("pointercancel", leave);
      document.fonts?.removeEventListener("loadingdone", wake);
      observer?.disconnect();
    };
  }, [inline]);

  useIsomorphicLayoutEffect(() => {
    const container = containerRef.current;
    if (!container || inline || !window.ResizeObserver) return;

    const resize = () => {
      const { width: containerW, height: containerH } = container.getBoundingClientRect();
      const nextFontSize = Math.max(
        chars.length ? containerW / (chars.length / 2) : minFontSize,
        minFontSize,
      );
      setFontSize(nextFontSize);
      setScaleY(scale && containerH > 0 ? containerH / nextFontSize : 1);
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    return () => observer.disconnect();
  }, [chars.length, minFontSize, scale, inline]);

  useEffect(() => {
    const title = titleRef.current;
    const container = containerRef.current;
    if (!title || !container) return;

    const motionQuery = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const applied = [];
    let rafId = 0;
    let last = 0;
    let idleFrames = 0;
    let clock = 0;
    let engage = 0;

    const tick = (now) => {
      rafId = 0;
      if (!visibleRef.current || motionQuery?.matches) {
        last = 0;
        return;
      }
      // Keep the full pointer response while limiting variable-font layout at rest.
      if (last && !cursorRef.current.seen && !ripplesRef.current.length && now - last < 40) {
        rafId = requestAnimationFrame(tick);
        return;
      }
      const elapsed = last ? Math.min(now - last, 64) : 1000 / 60;
      last = now;

      const options = optionsRef.current;
      const idleMode =
        (options.idle === "wave" || options.idle === "pulse") && !motionQuery?.matches
          ? options.idle
          : "none";
      const mouse = mouseRef.current;
      const cursor = cursorRef.current;
      const lag = 1000 * options.smoothing * options.smoothing;
      const follow = lag > 1 ? 1 - Math.exp(-elapsed / lag) : 1;
      mouse.x += (cursor.x - mouse.x) * follow;
      mouse.y += (cursor.y - mouse.y) * follow;

      const present = cursor.seen ? 1 : 0;
      engage += (present - engage) * (1 - Math.exp(-elapsed / 320));
      if (Math.abs(present - engage) < 0.002) engage = present;
      const idling = idleMode !== "none" && engage < 1 && (cursor.seen || clock < WAVE_PERIOD);
      if (idling) clock += (elapsed / 1000) * options.idleSpeed;

      const ripples = ripplesRef.current;
      while (ripples.length && now - ripples[0].start > RIPPLE_LIFE * 1000) ripples.shift();

      const titleRect = title.getBoundingClientRect();
      const maxDist = Math.max(titleRect.width * options.radius, 1);
      const spread = Math.max(options.radius * 2, 0.2);
      const spans = spansRef.current;
      const centers = spans.map((span) => {
        if (!span) return null;
        const rect = span.getBoundingClientRect();
        return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
      });

      let changed = false;
      spans.forEach((span, i) => {
        const center = centers[i];
        if (!span || !center) return;

        const pointer = clamp01(1 - dist(mouse, center) / maxDist);
        const position = (center.x - titleRect.left) / Math.max(titleRect.width, 1);
        const resting = idling ? getIdlePressure(idleMode, position, clock, spread) : 0;
        let pressure = resting * (1 - engage) * (inline ? 0.46 : 1) + pointer * engage;
        if (ripples.length) {
          const swell = getRipplePressure(ripples, center, now, titleRect.width);
          pressure = 1 - (1 - pressure) * (1 - swell);
        }

        // Roboto Flex uses a continuous slant axis. Keep running text readable at rest.
        const wdth = options.width ? Math.round(inline ? 98 + 28 * pressure : 25 + 126 * pressure) : 100;
        const wght = options.weight ? Math.round(inline ? 755 + 230 * pressure : 100 + 900 * pressure) : 400;
        const slant = options.italic ? (-10 * pressure).toFixed(2) : "0";
        const alphaVal = options.alpha ? pressure.toFixed(2) : "";
        const tint = Math.round((1 - (1 - pressure) * (1 - pressure)) * 100);
        const color = options.pressureColor
          ? `color-mix(in oklab, ${options.pressureColor} ${tint}%, ${options.textColor})`
          : "";
        const settings = `'wght' ${wght}, 'wdth' ${wdth}, 'slnt' ${slant}`;
        const previous = applied[i];

        if (
          !previous ||
          previous.span !== span ||
          previous.settings !== settings ||
          previous.alphaVal !== alphaVal ||
          previous.color !== color
        ) {
          span.style.fontVariationSettings = settings;
          span.style.opacity = alphaVal;
          span.style.color = color;
          applied[i] = { span, settings, alphaVal, color };
          changed = true;
        }
      });

      const moving = Math.abs(cursor.x - mouse.x) > 0.1 || Math.abs(cursor.y - mouse.y) > 0.1;
      const animating = moving || idling || engage !== present || ripples.length > 0;
      idleFrames = animating ? 0 : idleFrames + 1;

      if (animating || (changed && idleFrames < 60)) rafId = requestAnimationFrame(tick);
      else last = 0;
    };

    const wake = () => {
      if (!rafId && visibleRef.current && !motionQuery?.matches) rafId = requestAnimationFrame(tick);
    };

    const onMotionChange = () => {
      cancelAnimationFrame(rafId);
      rafId = 0;
      last = 0;
      ripplesRef.current.length = 0;
      applied.length = 0;
      for (const span of spansRef.current) {
        if (!span) continue;
        span.style.fontVariationSettings = "";
        span.style.opacity = "";
        span.style.color = "";
      }
      wake();
    };
    motionQuery?.addEventListener("change", onMotionChange);
    wakeRef.current = wake;
    wake();

    return () => {
      motionQuery?.removeEventListener("change", onMotionChange);
      cancelAnimationFrame(rafId);
      wakeRef.current = null;
    };
  }, [inline]);

  useEffect(() => {
    wakeRef.current?.();
  }, [fontSize, scaleY, text, flex, fontFamily]);

  const Wrapper = inline ? "span" : "div";
  const Title = inline ? "span" : "h1";
  const titleStyle = {
    fontFamily,
    fontSize: inline ? "inherit" : fontSize,
    transform: scale && !inline ? `scaleY(${scaleY})` : undefined,
    color: textColor,
    display: flex ? "flex" : "block",
    justifyContent: flex ? "space-between" : undefined,
    "--text-pressure-stroke-width": `${strokeWidth}px`,
    "--text-pressure-stroke-color": strokeColor,
  };

  return (
    <Wrapper ref={containerRef} className={inline ? "text-pressure is-inline" : "text-pressure"}>
      <Title
        ref={titleRef}
        className={`text-pressure-title ${stroke ? "is-stroke" : ""} ${className}`}
        style={titleStyle}
      >
        <span className="sr-only">{text}</span>
        {chars.map((char, i) => (
          <span
            key={i}
            ref={(el) => {
              spansRef.current[i] = el;
            }}
            data-char={char}
            aria-hidden="true"
          >
            {char}
          </span>
        ))}
      </Title>
    </Wrapper>
  );
};

export default TextPressure;
