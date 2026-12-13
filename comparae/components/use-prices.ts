import { useEffect, useState } from "react";
import { catalog, when, type Product, type Quote } from "./catalog";

type Update = { id: string; url: string; price: number | null; checkedAt: string };
const interval = 15 * 60 * 1000;

function updatedCatalog(results: Update[]): Product[] {
  const updates = new Map(results.map((r) => [r.url, r]));
  return catalog.map((p) => {
    const offers: Quote[] = [];
    for (const saved of p.offers) {
      const update = updates.get(saved.url);
      // Never replace a link, store or variant with data from a search result.
      if (!update || p.id !== update.id || !Number.isFinite(Date.parse(update.checkedAt))) {
        offers.push(saved);
      } else if (update.price !== null) {
        offers.push(
          Number.isFinite(update.price) && update.price > 0
            ? { ...saved, price: update.price, checkedAt: update.checkedAt }
            : saved,
        );
      }
    }
    return { ...p, offers: offers.sort((a, b) => a.price - b.price) };
  });
}

export function usePriceCatalog() {
  const [items, setItems] = useState(catalog);
  useEffect(() => {
    if (location.protocol === "file:") return;
    let active = true;
    let due = 0;
    let timer = 0;
    let pending = false;
    const controller = new AbortController();
    async function refresh() {
      if (document.hidden || pending || Date.now() < due) return;
      pending = true;
      try {
        const response = await fetch("/api/prices", {
          cache: "no-store",
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(16000)]),
        });
        if (!response.ok) throw Error();
        const { results } = await response.json();
        if (!Array.isArray(results)) throw Error();
        if (active) setItems(updatedCatalog(results));
      } catch {
        // Keep the last successful observation including its original timestamp.
      } finally {
        pending = false;
        due = Date.now() + interval;
        if (active) timer = window.setTimeout(refresh, interval);
      }
    }
    void refresh();
    document.addEventListener("visibilitychange", refresh);
    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  return items;
}

const time = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Sao_Paulo",
});
export function quoteDate(p: Product, o: Quote) {
  return o.checkedAt ? "Consulta " + time.format(new Date(o.checkedAt)) : "Ref. " + when(p.date);
}
