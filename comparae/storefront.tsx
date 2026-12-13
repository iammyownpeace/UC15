import { municipality,localMenu } from "./js/delivery";
import {DeliveryNotice, readCity, saveCity} from "./components/delivery";
import { hrefFor, listenRoutes, routeNow, setMetadata } from "./components/router";
import { useEffect, useMemo, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { MemberProvider,useMember,ThemePicker } from "./components/member";
import {Toolbox} from "./components/tools";
import {Plans} from "./components/plans";
import {Account,AlertCenter} from "./components/account";
import { ArrowRight, Bell, ChevronDown, Heart, MapPin, Menu, Scale, UserRound, X } from "lucide-react";
import { Home, Help, SearchBox } from "./components/home";
import { Statistics } from "./components/analytics";
import { Room } from "./components/room";
import { Offers, LocationPicker } from "./components/live-offers";
import { usePriceCatalog } from "./components/use-prices";
import { Breadcrumb, Categories, Comparison, Empty, Grid, ProductPage } from "./components/products";
import {
  ShopContext,
  category,
  correction,
  searchHash,
  emptyAddress,
  findProducts,
  product,
  readList,
  readName,
  useShop,
} from "./components/catalog";

function Logo() {
  return (
    <a className="wordmark" href={hrefFor("inicio")} aria-label="Comparaê, início">
      <img src="assets/favicon.svg" width="37" height="37" alt="" />
      comparaê
    </a>
  );
}
function NavLabel({ children }: { children: string }) {
  return (
    <span className="nav-roll">
      <span>{children}</span>
    </span>
  );
}

function Header({ route }: { route: string }) {
  const { favorites, selected, address, changeAddress } = useShop();
  const [menu, setMenu] = useState("");
  const ref = useRef<HTMLElement>(null);
  const {user}=useMember();
  const name=user?.name||readName();
  const unread=user?.notices.filter(n=>!n.seen).length||0;
  useEffect(() => {
    function outside(e: Event) {
      if (!ref.current?.contains(e.target as Node)) setMenu("");
    }
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") setMenu("");
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape);
    };
  }, []);
  const cep = address.city
    ? address.city + " · " + address.state
    : address.coords
      ? "Minha região"
      : "Informar CEP";
  return (
    <header
      className="site-header"
      ref={ref}
      onClick={(e) => {
        if ((e.target as Element).closest("a")) setMenu("");
      }}
    >
      <div className="page-width nav-shell">
        <Logo />
        <nav className="nav-links" aria-label="Principal">

          <button aria-expanded={menu === "cats"} onClick={() => setMenu(menu === "cats" ? "" : "cats")}>
            <NavLabel>Categorias</NavLabel> <ChevronDown size={15} />
          </button>
          <a href={hrefFor("comparar")} aria-current={route === "comparar" ? "page" : undefined}>
            <NavLabel>Comparar</NavLabel>
            {!!selected.length && <b>{selected.length}</b>}
          </a>
          <a href={hrefFor("ferramentas")} aria-current={route==="ferramentas"?"page":undefined}><NavLabel>Ferramentas</NavLabel></a>
          <a className="plans-link" href={hrefFor("planos")} aria-current={route==="planos"?"page":undefined}><NavLabel>Planos</NavLabel></a>
        </nav>
        <div className="utilities">
          <button
            aria-label={cep}
            className="place"
            onClick={() => {
              setMenu("");
              changeAddress();
            }}
          >
            <MapPin size={20} />
            <span>{cep}</span>
          </button>
          <a className="saved-link" href={hrefFor("favoritos")} aria-label={"Favoritos, " + favorites.length}>
            <Heart size={20} />
            <span>Favoritos</span>
            {!!favorites.length && <b>{favorites.length}</b>}
          </a>
          <a href={hrefFor("alertas")} className="icon alerts-icon" aria-label={"Alertas, "+unread+" novos"}><Bell size={20}/>{!!unread&&<b>{unread}</b>}</a>
          <a
            href={hrefFor("conta")}
            className="account icon"
            aria-label={name ? "Perfil de " + name : "Entrar ou criar conta"}
            title={name || "Meu perfil"}
          >
            {name ? name[0].toUpperCase() : <UserRound size={20} />}
          </a>
          <button
            className="menu-button icon"
            aria-label="Menu"
            aria-expanded={menu === "nav"}
            onClick={() => setMenu(menu ? "" : "nav")}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
        {menu && (
          <div className="dropdown">
            {menu === "nav" && (
              <nav>
                <a href={hrefFor("inicio")}>Início</a>
                <a href={hrefFor("catalogo")}>Todos os produtos</a>
                <a href={hrefFor("comparar")}>Comparar ({selected.length})</a>
                <a href={hrefFor("como-funciona")}>Como funciona</a>
                <a href={hrefFor("planos")}>Planos</a><a href={hrefFor("ferramentas")}>Ferramentas</a><a href={hrefFor("alertas")}>Alertas</a><a href={hrefFor("conta")}>{name || "Entrar ou criar conta"}</a>
              </nav>
            )}
            <div className="section-title">
              <h2>Categorias</h2>
              <a href={hrefFor("catalogo")} className="link-action">
                Ver catálogo <ArrowRight size={16} />
              </a>
            </div>
            <Categories />
          </div>
        )}
      </div>
    </header>
  );
}
function Modal({ title, children, close }: { title: string; children: ReactNode; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dlg = ref.current!;
    dlg.showModal();
    return () => dlg.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby="modal-title"
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div>
        <div className="section-title">
          <h2 id="modal-title">{title}</h2>
          <button className="icon" onClick={close} aria-label="Fechar">
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
function Footer({ route }: { route: string }) {
  return (
    <footer className="site-footer">
      <div className="page-width">
        <div className="footer-top">
          <Logo />
          <nav>
            <a href={hrefFor("catalogo")}>Catálogo</a>
            <a href={hrefFor("como-funciona")}>Como funciona</a>
            <a href={hrefFor("planos")}>Planos</a>
            <a href={hrefFor("ferramentas")}>Ferramentas</a>
            <a href="privacidade.html">Privacidade</a>
            <a href="termos.html">Termos de uso</a>
            <a href="devolucoes.html">Trocas e devoluções</a>
          </nav>
        </div>
        <ThemePicker/><Statistics route={route} />
        <div className="footer-bottom">
          <span>© 2026 Comparaê</span>
          <span>Preço final, estoque e entrega são confirmados na loja.</span>
        </div>
      </div>
    </footer>
  );
}
const FAV = "comparae.favorites.v1",
  COMP = "comparae.compare.v1";
const alias: Record<string, string> = {
  tecnologia: "categoria/eletronicos",
  alimentacao: "categoria/delivery",
  estilo: "buscar=moda",
  "categoria/moda": "buscar=moda",
  outros: "catalogo",
  duvidas: "como-funciona",
  "entenda-total": "como-funciona",
  "search-query": "inicio",
};
function App() {
  const prices = usePriceCatalog();
  const [address, setAddress] = useState(readCity);
  const cityId=municipality(address);
  const catalog = useMemo(()=>prices.map(p=>localMenu(p,cityId)),[prices,cityId]);
  const visible = useMemo(()=>catalog.filter(p=>p.cat!=="delivery"||p.offers.length),[catalog]);
  const [raw, setRoute] = useState(routeNow);
  const {user,act}=useMember();
  const [guestFavorites, setFavorites] = useState(() => readList(FAV, catalog.length));
  const favorites=user?.favorites??guestFavorites;
  const [selected, setSelected] = useState(() => readList(COMP, 4));

  const [zoomSrc,setZoomSrc]=useState("");
  const [modal, setModal] = useState("");
  const [status, setStatus] = useState("");
  const timer = useRef(0);
  const route = Object.prototype.hasOwnProperty.call(alias, raw) ? alias[raw] : raw;
  const [page, slug] = route.split("/");
  const query = route.startsWith("buscar=")
    ? new URLSearchParams(route).get("buscar")?.trim().slice(0, 100) || ""
    : "";
  const item = page === "produto" ? catalog.find((p) => p.id === slug) : undefined;
  const cat = page === "categoria" ? category(slug) : undefined;
  const home = route === "inicio";
  const close = () => setModal("");
  useEffect(() => {
    const go = () => {
      setRoute(routeNow());
      close();
      setStatus("");
    };
    const sync = () => {
      setFavorites(readList(FAV, catalog.length));
      setSelected(readList(COMP, 4));
    };
    const unsubscribe = listenRoutes(go);
    window.addEventListener("storage", sync);
    window.addEventListener("pageshow", sync);
    return () => {
      unsubscribe();
      window.removeEventListener("storage", sync);
      window.removeEventListener("pageshow", sync);
    };
  }, []);
  useLayoutEffect(() => {
    setMetadata(route === "categorias" ? "catalogo" : route);
    window.scrollTo({ top: 0, behavior: "instant" });
    if (location.hash || !home) document.querySelector<HTMLElement>("main")?.focus({ preventScroll: true });
  }, [raw]);
  function notify(message: string) {
    clearTimeout(timer.current);
    setStatus(message);
    timer.current = window.setTimeout(() => setStatus(""), 2800);
  }
  function save(key: string, ids: string[]) {
    if (key === FAV) setFavorites(ids);
    else setSelected(ids);
    try {
      localStorage.setItem(key, JSON.stringify(ids));
    } catch {
      notify("Armazenamento bloqueado. A seleção vale apenas nesta página.");
    }
  }
  function toggle(id: string, fav: boolean) {
    const list = fav ? favorites : selected;
    const remove = list.includes(id);
    if (!fav && !remove && list.length >= 4) {
      notify("Remova um produto para comparar outro. O limite é quatro.");
      return;
    }
    if(fav&&user){void act("favorite",{product:id,enabled:!remove}).then(()=>notify(remove?"Removido dos favoritos":"Salvo na conta")).catch(e=>notify(e.message));return}
    if (fav) notify(remove ? "Removido dos favoritos" : "Adicionado aos favoritos");
    save(fav ? FAV : COMP, remove ? list.filter((x) => x !== id) : [...list, id]);
  }
  const results = query ? findProducts(query, catalog) : [];
  const matches = results.filter(p=>p.cat!=="delivery"||p.offers.length);
  const foodSearch = results.length>0 && results.every(p=>p.cat==="delivery");
  const deliveryItems=cat?.id==="delivery"?visible.filter(p=>p.cat==="delivery"):[];
  const saved = catalog.filter((p) => favorites.includes(p.id));
  const selection=route==="catalogo"||route==="categorias"?visible:[];
  const content = item ? (
    <ProductPage key={item.cat==="delivery"?cityId:item.id} p={item} zoom={src=>{setZoomSrc(src);setModal("zoom")}} />
  ) : cat ? (
    <>
      <Breadcrumb name={cat.name} />
      <Room categoryId={cat.id} />
      {cat.id==="delivery" ? <>
        <DeliveryNotice hasOffers={!!deliveryItems.length}/>
        {!!deliveryItems.length && <Grid key={cityId} section="delivery" title="Pratos na sua cidade" items={deliveryItems} />}
        <Offers query="Restaurantes" type="food" />
      </> : <Grid section={cat.id} title="Produtos em destaque" items={visible.filter((p) => p.cat === cat.id)} />}
    </>
  ) : query.length >= 2 ? (
    <>
      <Breadcrumb name="Busca" />
      <h1>Resultados para “{query}”</h1>
      {!matches.length && correction(query) && (
        <p>
          Você quis dizer{" "}
          <a className="link-action" href={hrefFor(searchHash(correction(query)).slice(1))}>
            {correction(query)}
          </a>
          ?
        </p>
      )}
      {foodSearch && <DeliveryNotice hasOffers={!!matches.length} />}
      {matches.length ? (
        <Grid key={cityId} title="No catálogo" section={foodSearch?"delivery":undefined} items={matches} browse={!foodSearch} />
      ) : foodSearch ? null : (
        <p>Não encontramos uma ficha no catálogo. Consulte as lojas abaixo.</p>
      )}
      <Offers
        query={query}
        type={foodSearch ? "food" : undefined}
      />
    </>
  ) : route === "favoritos" ? (
    <>
      <Breadcrumb name="Favoritos" />
      <h1>Meus favoritos</h1>
      {saved.length ? (
        <Grid items={saved} title={user?"Salvos na conta":"Salvos neste navegador"} />
      ) : (
        <Empty title="Sua lista está vazia" detail="Toque no coração de um produto para encontrá-lo aqui." />
      )}
    </>
  ) : ["ferramentas","orcamento","carrinho","lens","setup","ia","lojas","painel"].includes(route)?<Toolbox route={route}/>:route==="planos"?<Plans/>:route==="conta"?<Account/>:route==="alertas"?<AlertCenter/>:route === "comparar" ? (
    <Comparison />
  ) : route === "como-funciona" ? (
    <Help />
  ) : ["catalogo", "categorias"].includes(route) ? (
    <>
      <Breadcrumb name="Catálogo" />
      <h1>Todas as categorias</h1><p>{selection.filter(p=>p.cat!=="delivery"&&p.offers.length>=2).length.toLocaleString("pt-BR")} fichas com preços de duas ou mais lojas. O catálogo selecionado reúne {selection.length.toLocaleString("pt-BR")} produtos e variações, incluindo referências. Confira a data de cada preço.</p>
      <Categories />
      <Grid title="Todos os produtos" />
    </>
  ) : (
    <Empty title="Página não encontrada" detail="Encontre o produto pelo nome ou pela categoria." />
  );
  const tray = selected.length > 0 && route !== "comparar" && route !== "carrinho";
  return (
    <ShopContext.Provider
      value={{
        catalog,
        favorites,
        selected,
        address,
        changeAddress: () => setModal("location"),
        favorite: (id) => toggle(id, true),
        compare: (id) => toggle(id, false),
        clear: () => save(COMP, []),
        notify,
      }}
    >
      <button className="skip-link" onClick={() => document.querySelector("main")?.focus()}>
        Pular para o conteúdo
      </button>
      <Header route={route} />
      <main key={raw} id="conteudo" tabIndex={-1} className={home ? "" : "page-width inner"}>
        {home ? (
          <Home />
        ) : (
          <>
            {!["planos","conta","alertas","painel","ferramentas","lens","setup","ia","orcamento","lojas","carrinho"].includes(route)&&<SearchBox initial={query} />}
            {content}
          </>
        )}
      </main>
      <Footer route={route} />
      {tray && (
        <div className="tray-space">
          <div className="tray">
            <Scale size={21} />
            <b>{selected.length} de 4</b>
            <div>
              {selected.map((id) => (
                <button
                  key={id}
                  onClick={() => toggle(id, false)}
                  aria-label={"Remover " + product(id)?.name}
                >
                  <img src={product(id)?.photo} alt="" />
                  <X size={11} />
                </button>
              ))}
            </div>
            <a href={hrefFor("comparar")} className="primary">
              Comparar <ArrowRight size={16} />
            </a>
            <button className="icon" onClick={() => save(COMP, [])} aria-label="Limpar seleção">
              <X size={19} />
            </button>
          </div>
        </div>
      )}
      <div className={"toast" + (tray ? " raised" : "")} role="status">
        {status}
      </div>
      {modal === "location" && (
        <Modal title="Sua localização" close={close}>
          <LocationPicker
            close={close}
            onSave={(data) => {
              setAddress(data);
              saveCity(data);
              close();
              notify("Localização definida para esta visita.");
            }}
          />
          {(address.city || address.cep || address.coords) && (
            <button
              className="link-action"
              onClick={() => {
                setAddress(emptyAddress);
                saveCity(emptyAddress);
                close();
              }}
            >
              Remover localização
            </button>
          )}
        </Modal>
      )}
      {modal === "zoom" && item && (
        <Modal title={item.name} close={close}>
          <img className="zoom" src={zoomSrc||item.photo} alt={item.name} />
        </Modal>
      )}
    </ShopContext.Provider>
  );
}
createRoot(document.getElementById("app")!).render(<MemberProvider><App /></MemberProvider>);
