import { CityPicker } from "./delivery";
import { cityAt } from "../js/delivery";
import { useEffect, useState } from "react";
import { ArrowUpRight, LoaderCircle, MapPin, RotateCw, Store } from "lucide-react";
import { categoryFor, providersFor } from "../js/stores";
import { outside, safeUrl, useShop } from "./catalog";

import { StoreListings, type Listing } from "./store-listings";

type Result = { items: Listing[]; message: string };

export function Offers({
  query,
  type,
  related = false,
  barcode = "",
}: {
  query: string;
  type?: string;
  related?: boolean;
  barcode?: string;
}) {
  const { address, changeAddress } = useShop();
  const category = type || categoryFor(query);
  const delivery = category === "food";
  const localFile = window.location.protocol === "file:";
  const [byName, setByName] = useState(false);
  const exact = barcode && !byName;
  const term = exact ? barcode : query;
  const [refresh, setRefresh] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const providers = providersFor(query, address, category);
  useEffect(() => {
    if (localFile || delivery) return;
    const controller = new AbortController();
    let current = true;
    const timer = window.setTimeout(() => controller.abort(), 15500);
    setResult(null);
    async function load() {
      try {
        const response = await fetch("/api/search", {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ q: term, category, cep: address.cep }),
          signal: controller.signal,
          cache: "no-store",
        });
        if (response.status === 429) {
          if (current)
            setResult({
              items: [],
              message: "Muitas consultas seguidas. Aguarde um minuto para atualizar os preços.",
            });
          return;
        }
        if (!response.ok) throw Error();
        const payload = await response.json();
        if (!Array.isArray(payload.items)) throw Error();
        const failed = Array.isArray(payload.unavailable) ? payload.unavailable : [];
        const sources = new Set(payload.items.map((i: Listing) => i.source)).size;
        const message = payload.items.length
          ? "Ofertas de " + sources + (sources === 1 ? " loja" : " lojas") + " · horários de Brasília"
          : "Nenhuma oferta nas lojas que responderam.";
        if (current)
          setResult({
            items: payload.items,
            message: message + (failed.length ? " · Sem resposta de " + failed.join(", ") : ""),
          });
      } catch {
        if (current)
          setResult({
            items: [],
            message: "As lojas não responderam a tempo. Tente novamente ou abra uma loja abaixo.",
          });
      } finally {
        clearTimeout(timer);
      }
    }
    load();
    return () => {
      current = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [term, category, delivery, localFile, address.cep, refresh]);

  return (
    <section className="block offers-block">
      <div className="section-title">
        <h2>
          {delivery
            ? "Conferir nos aplicativos"
            : localFile
              ? "Pesquisar nas lojas"
              : exact
                ? "Ofertas com o mesmo código"
                : related
                  ? "Outros resultados nas lojas"
                  : "Ofertas das lojas"}
        </h2>
        <button className="link-action" onClick={changeAddress}>
          <MapPin size={17} />
          {address.city || (delivery ? "Minha região" : "Informar CEP")}
        </button>
      </div>
      {delivery ? (
        <p>Os links abrem buscas externas. Cada aplicativo confirma as unidades que atendem seu endereço.</p>
      ) : localFile ? (
        <p>Os preços salvos são referências. Abra a loja para consultar o valor atual.</p>
      ) : (
        <>
          {barcode && (
            <div className="code-filter">
              <span>GTIN {barcode}</span>
              <button
                className="link-action"
                onClick={() => {
                  setResult(null);
                  setByName(!byName);
                }}
              >
                {exact ? "Buscar pelo nome" : "Comparar pelo código"}
              </button>
            </div>
          )}
          <div className="live-status" role="status">
            {!result && <LoaderCircle className="spin" size={19} />}
            <span>{result?.message || "Consultando preços e estoque nas lojas…"}</span>
            {result && (
              <button
                className="link-action"
                title="O Comparaê pode reutilizar a consulta por dois minutos"
                onClick={() => setRefresh(refresh + 1)}
              >
                <RotateCw size={16} />
                Atualizar
              </button>
            )}
          </div>
          {!result && (
            <div className="listing-skeleton" aria-hidden="true">
              <i />
              <i />
            </div>
          )}
          {!!result?.items.length && <StoreListings items={result.items} />}
        </>
      )}
      <details className="providers" open={!result?.items.length}>
        <summary>{delivery ? "Aplicativos e restaurantes" : "Pesquisar em outras lojas"}</summary>
        <div>
          {providers.map((provider) => (
            <a {...outside} key={provider.name} href={safeUrl(provider.url)} title={provider.detail}>
              <Store size={18} />
              {provider.name}
              {provider.url.startsWith("https://www.google.com/search?") &&
              provider.name !== "Google Shopping"
                ? " · Google"
                : ""}
              <ArrowUpRight size={16} />
            </a>
          ))}
        </div>
      </details>
      <small>A compra é feita na loja. Confirme modelo, entrega e total antes do pagamento.</small>
    </section>
  );
}

export function LocationPicker({
  onSave,
  close,
}: {
  onSave: (address: import("./catalog").Address) => void;
  close: () => void;
}) {
  const { address } = useShop();
  const [cep, setCep] = useState(address.cep);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [active] = useState(() => new AbortController());
  useEffect(() => () => active.abort(), [active]);
  async function lookup() {
    if (cep.length !== 8) {
      setError("Digite os oito números do CEP.");
      return;
    }
    setBusy(true);
    setError("");
    const timer = window.setTimeout(() => {
      if (!active.signal.aborted) setError("Consulta demorada. Confira a conexão e tente novamente.");
    }, 9000);
    try {
      const response = await fetch("https://viacep.com.br/ws/" + cep + "/json/", {
        credentials: "omit",
        referrerPolicy: "no-referrer",
        signal: AbortSignal.any([active.signal, AbortSignal.timeout(10000)]),
      });
      if (!response.ok) throw Error();
      const data = await response.json();
      if (
        data.erro ||
        typeof data.localidade !== "string" ||
        !data.localidade.trim() ||
        !/^[A-Z]{2}$/.test(data.uf)
      ) {
        setError("CEP não encontrado. Confira os números.");
        return;
      }
      if (!active.signal.aborted)
        onSave({
          cep,
          city: data.localidade,
          state: String(data.uf || ""),
          district: String(data.bairro || ""),
          coords: null,
        });
    } catch {
      if (!active.signal.aborted) setError("Não foi possível consultar o CEP. Tente de novo.");
    } finally {
      clearTimeout(timer);
      setBusy(false);
    }
  }
  function gps() {
    if (!navigator.geolocation) {
      setError("Localização indisponível. Use o CEP.");
      return;
    }
    setBusy(true);
    setError("");
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          const response = await fetch("assets/municipios.json", {
            signal: AbortSignal.any([active.signal, AbortSignal.timeout(9000)]),
          });
          if (!response.ok) throw Error();
          const place = cityAt(coords, await response.json());
          if (active.signal.aborted) return;
          if (!place || coords.accuracy > 5000) {
            setError(
              "Não conseguimos confirmar uma cidade com cardápio. Informe seu CEP ou selecione uma cidade.",
            );
            return;
          }
          onSave({
            cep: "",
            city: place[0],
            state: place[1],
            district: "",
            coords: { latitude: coords.latitude, longitude: coords.longitude },
          });
        } catch {
          if (!active.signal.aborted)
            setError("Não foi possível confirmar sua cidade. Use o CEP ou a lista.");
        } finally {
          if (!active.signal.aborted) setBusy(false);
        }
      },
      () => {
        setBusy(false);
        setError("Localização indisponível. Autorize o acesso ou informe um CEP.");
      },
      { timeout: 10000 },
    );
  }
  return (
    <div className="location-form">
      <p>O ViaCEP identifica a cidade pelo CEP. Para cotar o frete, o CEP é enviado às lojas consultadas.</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!busy) void lookup();
        }}
      >
        <label htmlFor="cep-input">CEP de entrega</label>
        <div>
          <input
            id="cep-input"
            inputMode="numeric"
            autoComplete="postal-code"
            placeholder="00000-000"
            value={cep.replace(/^(\d{5})(\d+)/, "$1-$2")}
            onChange={(e) => setCep(e.target.value.replace(/\D/g, "").slice(0, 8))}
            disabled={busy}
          />
          <button className="primary" disabled={busy}>
            {busy ? "Aguarde…" : "Aplicar"}
          </button>
        </div>
      </form>
      <CityPicker onSave={onSave} busy={busy} />
      <p role="status">{error}</p>
      <button className="link-action" disabled={busy} onClick={gps}>
        <MapPin size={18} />
        Usar minha localização
      </button>
      <small>
        Conferimos a cidade neste aparelho. Só a cidade e o estado ficam salvos nesta aba. O Google Maps
        recebe as coordenadas se você abrir o mapa.
      </small>
      <button className="secondary" onClick={close}>
        Cancelar
      </button>
    </div>
  );
}
