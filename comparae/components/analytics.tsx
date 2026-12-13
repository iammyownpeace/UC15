import { useEffect, useState } from "react";
import { publicPath, sections } from "../js/pages";
import { product, category } from "./catalog";

const id = document.querySelector<HTMLMetaElement>('meta[name="ga4-id"]')?.content || "";
const configured =
  /^G-[A-Z0-9]{5,24}$/.test(id) &&
  location.protocol === "https:" &&
  location.origin === document.querySelector<HTMLMetaElement>('meta[name="site-origin"]')?.content;
const key = "comparae.statistics.v1";
const analytics = window as Window & { dataLayer?: unknown[] };
let loaded = false;

function gtag(..._args: unknown[]) {
  (analytics.dataLayer ??= []).push(arguments);
}

function pageView(route: string) {
  const [name, slug] = route.split("/");
  const valid =
    sections.includes(route) ||
    (name === "produto" && product(slug)) ||
    (name === "categoria" && category(slug));
  if (!valid || route.split("/").length > 2) return;
  const data = {
    page_location: location.origin + publicPath(route),
    page_title: document.title,
    page_referrer: "",
  };
  if (!loaded) {
    gtag("js", new Date());
    gtag("config", id, {
      ...data,
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      cookie_domain: location.hostname,
    });
    const script = document.createElement("script");
    script.async = true;
    script.src = "https://www.googletagmanager.com/gtag/js?id=" + id;
    document.head.append(script);
    loaded = true;
  }
  gtag("event", "page_view", data);
}

export function Statistics({ route }: { route: string }) {
  const [on, setOn] = useState(() => {
    try {
      return configured && localStorage.getItem(key) === "yes";
    } catch {
      return false;
    }
  });
  useEffect(() => {
    if (configured && on) pageView(route);
  }, [route, on]);
  if (!configured) return null;
  function toggle() {
    Reflect.set(window, "ga-disable-" + id, on);
    try {
      localStorage.setItem(key, on ? "no" : "yes");
    } catch {
      /* Applies only to this visit. */
    }
    if (on) {
      for (const name of ["_ga", "_ga_" + id.slice(2)]) {
        document.cookie = name + "=;Max-Age=0;path=/;Secure";
        document.cookie = name + "=;Max-Age=0;path=/;domain=" + location.hostname + ";Secure";
      }
    }
    setOn(!on);
  }
  return (
    <details className="statistics">
      <summary>Estatísticas</summary>
      <p>
        O Google Analytics usa cookies para contar visitas. A medição é opcional e está{" "}
        {on ? "ativada" : "desativada"}.
      </p>
      <button type="button" className="secondary" onClick={toggle}>
        {on ? "Desativar medição" : "Permitir medição"}
      </button>
    </details>
  );
}
