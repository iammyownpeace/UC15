import { useState, useEffect } from "react";
import { Bell, TrendingDown } from "lucide-react";
import { request, useMember } from "./member";
import { money, type Product } from "./catalog";
import { hrefFor } from "./router";

type Point = { at: string; cents: number };
const date = (at: string) =>
  new Date(at).toLocaleString("pt-BR", {
    timeZone: "America/Sao_Paulo",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
export function History({ p, stamp }: { p: Product; stamp?: string }) {
  const { user, act, offline } = useMember();
  const [days, setDays] = useState(30),
    [points, setPoints] = useState<Point[]>([]),
    [index, focus] = useState(-1);
  const [monitored, enable] = useState(false),
    [error, setError] = useState(""),
    [msg, say] = useState("");
  const existing = user?.alerts.find((a) => a.id === p.id);
  useEffect(() => {
    let active = true;
    const load = () =>
      request<{ points: Point[]; monitored: boolean }>("history?id=" + p.id + "&days=" + days)
        .then((data) => {
          if (active) {
            enable(data.monitored);
            setPoints(data.points);
            setError("");
            focus(-1);
          }
        })
        .catch((e) => {
          if (active) setError(e.message);
        });
    void load();
    const interval = setInterval(load, 900000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [p.id, days, stamp]);
  if (offline || p.cat === "delivery") return null;
  const vals = points.map((x) => x.cents),
    low = Math.min(...vals),
    high = Math.max(...vals),
    current = vals[vals.length - 1] ?? 0;
  const avg = vals.length ? Math.round(vals.reduce((x, y) => x + y, 0) / vals.length) : 0;
  const change = vals.length > 1 ? 100 * (current / vals[0] - 1) : 0;
  const at = index >= 0 && index < points.length ? index : points.length - 1;
  const start = Date.parse(points[0]?.at),
    duration = Date.parse(points[points.length - 1]?.at || "") - start;
  const x = (i: number) => 10 + (580 * (Date.parse(points[i].at) - start)) / (duration || 1);
  const y = (v: number) => (high === low ? 70 : 128 - (115 * (v - low)) / (high - low));
  return (
    <section className="history block">
      <div className="panel">
        <div className="section-title">
          <h2>
            <TrendingDown size={22} />
            Histórico de preços
          </h2>
          {monitored && (
            <div className="periods">
              {[7, 30, 90, 180, 365].map((d) => (
                <button
                  key={d}
                  aria-pressed={days === d}
                  aria-label={d + " dias"}
                  onClick={() => {
                    setDays(d);
                    focus(-1);
                    setPoints([]);
                  }}
                >
                  {d}d
                </button>
              ))}
            </div>
          )}
        </div>
        {error ? (
          <p role="status">{error}</p>
        ) : !monitored ? (
          <p>Este produto tem preços de referência. Ainda não há acompanhamento automático.</p>
        ) : !points.length ? (
          <p>Nenhum preço confirmado neste período.</p>
        ) : (
          <>
            <small>Menor preço consultado por rodada, sem frete · {date(points[points.length - 1].at)}</small>
            <div className="history-stats">
              {[
                ["Último", current],
                ["Mínimo", low],
                ["Médio", avg],
                ["Máximo", high],
              ].map(([label, value]) => (
                <span key={label}>
                  {label}
                  <b>{money(Number(value) / 100)}</b>
                </span>
              ))}
            </div>
            {points.length < 2 ? (
              <p>Primeira leitura registrada. O gráfico aparece a partir da segunda consulta.</p>
            ) : (
              <>
                <p>
                  Leitura anterior · {money(points[points.length - 2].cents / 100)} em{" "}
                  {date(points[points.length - 2].at)}
                </p>
                <svg
                  className="price-line"
                  role="img"
                  aria-label="Preços no período selecionado"
                  viewBox="0 0 600 145"
                  preserveAspectRatio="none"
                  onPointerMove={(e) => {
                    const box = e.currentTarget.getBoundingClientRect(),
                      pos = ((e.clientX - box.left) * 600) / box.width;
                    let near = 0;
                    for (let i = 1; i < points.length; i++)
                      if (Math.abs(x(i) - pos) < Math.abs(x(near) - pos)) near = i;
                    focus(near);
                  }}
                >
                  <path
                    d={"M10 " + y(avg) + " H590"}
                    stroke="currentColor"
                    strokeDasharray="4 5"
                    opacity=".26"
                  />
                  <polyline
                    points={points.map((p, i) => x(i) + "," + y(p.cents)).join(" ")}
                    stroke="var(--purple)"
                    strokeWidth="3"
                    fill="none"
                  />
                  <circle cx={x(at)} cy={y(vals[at])} r="6" fill="var(--purple)" />
                </svg>
                <input
                  type="range"
                  aria-label="Selecionar leitura"
                  min={0}
                  max={points.length - 1}
                  value={at}
                  onChange={(e) => focus(Number(e.target.value))}
                />
                <output>
                  {date(points[at].at)} · {money(vals[at] / 100)}
                </output>
                <p>
                  Variação de {change.toFixed(2).replace(".", ",")}% desde a primeira leitura do período. O
                  último preço está{" "}
                  {current === avg ? "na média" : current < avg ? "abaixo da média" : "acima da média"}.
                </p>
              </>
            )}
          </>
        )}
      </div>
      {monitored && (
        <div className="panel">
          <h2>
            <Bell size={21} />
            Alerta de preço
          </h2>
          <p>
            A leitura desta ficha depende das consultas ao site. O aviso considera o preço do produto sem
            frete.
          </p>
          <p>
            {existing
              ? "Meta de " + money(existing.target / 100)
              : "Receba um aviso quando uma loja atingir o valor escolhido."}
          </p>
          {user ? (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const target = Math.round(Number(new FormData(e.currentTarget).get("target")) * 100);
                try {
                  await act("alert", { product: p.id, target });
                  say("Alerta salvo.");
                } catch (e) {
                  say((e as Error).message);
                }
              }}
            >
              <label>
                Quero pagar até (R$)
                <input
                  name="target"
                  type="number"
                  step=".01"
                  min=".01"
                  max="10000000"
                  required
                  defaultValue={existing ? existing.target / 100 : ""}
                  placeholder="Seu preço"
                />
              </label>
              <button className="primary">{existing ? "Atualizar alerta" : "Criar alerta"}</button>
              <a className="link-action" href={hrefFor("alertas")}>
                Gerenciar alertas
              </a>
              <span role="status">{msg}</span>
            </form>
          ) : (
            <a className="secondary" href={hrefFor("conta")}>
              Entrar para criar alerta
            </a>
          )}
        </div>
      )}
    </section>
  );
}
