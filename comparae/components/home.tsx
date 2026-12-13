import { hrefFor, navigate } from "./router";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronRight, CircleCheck, Search, Scale, TrendingUp, X } from "lucide-react";
import TextPressure from "./ui/text-pressure";
import { ClosingTiles } from "./ui/closing-tiles-sphere";
import { Categories, Grid } from "./products";
import { Featured } from "./featured";

import {useMember} from "./member";
import { remember, recentTerms, saveTerms } from "../js/search-terms";
import { correction, findProducts, searchHash, useShop } from "./catalog";

export function SearchBox({ initial = "" }: { initial?: string }) {
  const {catalog}=useShop();
  const [query, setQuery] = useState(initial);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const field = useRef<HTMLInputElement>(null);
  const {user,act}=useMember();
  const [local,setRecent]=useState<string[]>(recentTerms);
  const recent=user?.searches.slice(0,5)??local;
  const record=(term:string)=>{if(user)void act("search",{term}).catch(()=>{});else setRecent(remember(term));};
  const fixed = query.trim().length >= 5 ? correction(query) : "";
  const suggestions: { href: string; label: string; photo?: string; term?: string }[] = query.trim()
    ? findProducts(query,catalog)
        .slice(0, 5)
        .map((p) => ({ label: p.name, photo: p.photo, href: hrefFor("produto/" + p.id) }))
    : recent.map((term) => ({ label: "Recente · " + term, term, href: hrefFor(searchHash(term).slice(1)) }));
  if (fixed && !suggestions.length)
    suggestions.push({
      label: "Você quis dizer “" + fixed + "”?",
      href: hrefFor(searchHash(fixed).slice(1)),
      term: fixed,
    });
  const show = open && suggestions.length > 0;
  function submit() {
    if (show && suggestions[active]) {
      const chosen = suggestions[active];
      if (chosen.term) record(chosen.term);
      navigate(chosen.href);
    } else if (query.trim().length >= 2) {
      record(query);
      const next = searchHash(query);
      if (location.hash === next) document.querySelector(".offers-block")?.scrollIntoView();
      else navigate(hrefFor(next.slice(1)));
    } else {
      field.current?.setCustomValidity("Digite pelo menos dois caracteres.");
      field.current?.reportValidity();
      return;
    }
    setOpen(false);
    field.current?.blur();
  }
  return (
    <form
      className="search"
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <Search size={23} />
      <input
        id="search-query"
        type="search"
        role="combobox"
        aria-label="Buscar produtos"
        aria-autocomplete="list"
        aria-expanded={show}
        aria-controls={show ? "matches" : undefined}
        aria-activedescendant={show && active >= 0 ? "match-" + active : undefined}
        autoComplete="off"
        ref={field}
        placeholder="Produto ou código"
        maxLength={100}
        value={query}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          e.target.setCustomValidity("");
          setQuery(e.target.value);
          setActive(-1);
          setOpen(true);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            setOpen(false);
            setActive(-1);
          }
          if (suggestions.length && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
            e.preventDefault();
            setOpen(true);
            setActive(
              e.key === "ArrowDown"
                ? (active + 1) % suggestions.length
                : active <= 0
                  ? suggestions.length - 1
                  : active - 1,
            );
          }
        }}
      />
      {query && (
        <button
          type="button"
          className="icon"
          aria-label="Limpar busca"
          onClick={() => {
            setQuery("");
            setActive(-1);
            field.current?.focus();
          }}
        >
          <X size={17} />
        </button>
      )}
      <button className="primary" type="submit">
        Buscar <ArrowRight size={18} />
      </button>
      {show && (
        <div className="matches">
          <div id="matches" role="listbox" aria-label="Sugestões da busca">
            {suggestions.map((p, i) => (
              <a
                key={p.href}
                role="option"
                tabIndex={-1}
                id={"match-" + i}
                aria-selected={i === active}
                href={p.href}
                onClick={() => {
                  if (p.term) record(p.term);
                  setOpen(false);
                  field.current?.blur();
                }}
                onMouseDown={(e) => e.preventDefault()}
              >
                {p.photo && <img src={p.photo} alt="" />}
                {p.label}
                <ChevronRight size={17} />
              </a>
            ))}
          </div>
          {!query.trim() && (
            <button
              type="button"
              className="link-action"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                saveTerms([]);if(user)void act("clearSearches").catch(()=>{});
                setRecent([]);
                setActive(-1);
                field.current?.focus();
              }}
            >
              {user?"Apagar buscas da conta":"Apagar buscas desta aba"}
            </button>
          )}
        </div>
      )}
    </form>
  );
}
function Headline() {
  return (
    <h1 className="headline">
      <span className="headline-line">
        <span>Compare</span> <span>preços.</span>
      </span>{" "}
      <TextPressure
        inline
        text="Pague menos."
        fontFamily={'"Roboto Flex", "DM Sans", sans-serif'}
        flex={false}
        radius={0.5}
        smoothing={0.5}
        idle="wave"
        idleSpeed={0.65}
        clickRipple
        textColor="var(--purple)"
      />
    </h1>
  );
}
function Scene() {
  const ref = useRef<HTMLDivElement>(null);
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (!window.IntersectionObserver) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShow(true);
          observer.disconnect();
        }
      },
      { rootMargin: "320px" },
    );
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, []);
  return (
    <div className="closing" ref={ref}>
      {show && (
        <ClosingTiles
          title="O que você quer comparar agora?"
          ctaLabel="Pesquisar produtos"
          ctaSub="Voltar à busca"
          href={hrefFor("inicio")}
          onCtaClick={() => document.getElementById("search-query")?.focus()}
          avatar={<Search size={23} color="#231a45" />}
          background="#191434"
          height="clamp(560px,64svh,700px)"
        />
      )}
    </div>
  );
}

export function Home() {
  return (
    <>
      <div className="page-width">
        <section className="hero">
          <div className="hero-copy">
            <Headline />
            <p>Veja quanto cada loja cobra pelo mesmo produto.</p>
            <SearchBox />
            <div className="suggest">
              <TrendingUp size={17} />
              <b>Sugestões</b>
              {["iPhone 16", "PS5", "Air fryer"].map((s) => (
                <a key={s} href={hrefFor(searchHash(s).slice(1))}>
                  {s}
                </a>
              ))}
            </div>
          </div>
          <Featured />
        </section>
        <section className="block category-block">
          <div className="section-title">
            <h2>Explore por categoria</h2>
            <a className="link-action" href={hrefFor("categorias")}>
              Ver todas <ArrowRight size={17} />
            </a>
          </div>
          <Categories />
        </section>
        <Grid title="Produtos em destaque" home />

        <a className="plan-banner block" href={hrefFor("planos")}><div><b>Comparaê <em>Pro</em></b><span>Conheça os planos e acompanhe as novidades.</span></div><strong>Ver planos <ArrowRight size={18}/></strong></a>
        <section className="block explainer">
          <h2>Como funciona</h2>
          <div>
            {(
              [
                [Search, "Busque um produto", "Escolha o modelo, a versão ou o prato que você quer."],
                [Scale, "Compare as opções", "Veja as fontes, confira o frete e simule o total."],
                [CircleCheck, "Escolha a loja", "Abra a loja e confirme as condições antes de pagar."],
              ] as const
            ).map(([Icon, title, description]) => (
              <article key={title}>
                <Icon size={24} />
                <h3>{title}</h3>
                <p>{description}</p>
              </article>
            ))}
          </div>
          <a className="link-action" href={hrefFor("como-funciona")}>
            Perguntas frequentes <ArrowRight size={17} />
          </a>
        </section>
      </div>
      <Scene />
    </>
  );
}

export function Help() {
  return (
    <section className="help">
      <h1>Como funciona</h1>
      <p>Pesquise um produto, compare as condições e abra a loja escolhida para finalizar a compra.</p>
      {[
        [
          "Os preços estão atualizados?",
          "O horário de Brasília indica quando o Comparaê consultou o produto na loja. Com o site aberto, a consulta se repete a cada 15 minutos nas lojas compatíveis. A indicação “Ref.” mostra um preço registrado na data informada. Clique no valor para abrir a loja ou o cardápio e confirmar o total.",
        ],
        [
          "Por que alguns preços têm só a data?",
          "Os cardápios e algumas lojas exigem consulta manual. Se uma loja não responder, também podemos mostrar uma referência datada. Os preços de delivery são da unidade indicada e podem mudar conforme o endereço e o horário.",
        ],
        [
          "Como saber se é o mesmo produto?",
          "Confira modelo, armazenamento, cor e tamanho. As ofertas de lojas diferentes só são agrupadas automaticamente quando têm o mesmo código de barras válido.",
        ],
        [
          "Como comparar o total?",
          "Clique em Comparar nos produtos que quiser. Abra a comparação e informe o frete e as taxas de cada opção. O resultado é uma simulação com os valores registrados. Confira descontos e condições de pagamento na loja.",
        ],
        [
          "Para que serve meu CEP?",
          "O ViaCEP identifica a cidade. Quando a integração com o Mercado Livre está disponível, o CEP permite estimar o frete para uma unidade. No Delivery, mostramos apenas unidades da cidade escolhida. A área atendida e as taxas dependem do endereço no aplicativo.",
        ],
        [
          "Onde ficam meus favoritos?",
          "Seus favoritos e a seleção para comparar ficam neste navegador. O perfil é opcional e local. Você pode apagar os dados na página de perfil.",
        ],
        [
          "Quem entrega o pedido?",
          "O Comparaê não recebe pagamentos ou pedidos. A compra, a entrega e o atendimento ficam a cargo da loja escolhida.",
        ],
      ].map(([q, a]) => (
        <details key={q}>
          <summary>{q}</summary>
          <p>{a}</p>
        </details>
      ))}
      <a className="primary" href={hrefFor("inicio")}>
        Voltar à busca <ArrowRight size={18} />
      </a>
    </section>
  );
}
