import { publicPath, pageInfo, tools } from "../js/pages";
import { catalog } from "./catalog";

// Opening the source directory in an editor's preview uses hash links as well.
const local = location.protocol === "file:" || !document.querySelector('meta[name="site-origin"]');
export function hrefFor(route: string) {
  if (local) return "#" + route;
  if (route === "favoritos" || route.startsWith("buscar=")) return "/#" + route;
  return publicPath(route);
}

function pathRoute(path: string) {
  if (path === "/" || path === "/index.html") return "inicio";
  if (/^\/[a-z]+\/$/.test(path) && Object.prototype.hasOwnProperty.call(tools,path.slice(1,-1)))return path.slice(1,-1);
  if (path === "/produtos/") return "catalogo";
  if (/^\/(?:(?:produto|categoria)\/[\w-]+|comparar|como-funciona)\/$/.test(path)) return path.slice(1, -1);
  return "";
}

export function routeNow() {
  return location.hash.slice(1) || pathRoute(location.pathname) || "inicio";
}

export function navigate(href: string) {
  if (local) location.hash = href;
  else {
    if (new URL(href, document.baseURI).href !== location.href) history.pushState(null, "", href);
    window.dispatchEvent(new Event("comparae:navigate"));
  }
}

export function listenRoutes(change: () => void) {
  function open(event: MouseEvent) {
    if (
      local ||
      event.defaultPrevented ||
      event.button ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      event.shiftKey
    )
      return;
    const a = event.target instanceof Element && event.target.closest<HTMLAnchorElement>("a[href]");
    if (
      !a ||
      a.target ||
      a.hasAttribute("download") ||
      a.origin !== location.origin ||
      !pathRoute(a.pathname)
    )
      return;
    if (a.hash && !/^#(?:favoritos|buscar=)/.test(a.hash)) return;
    event.preventDefault();
    if (a.href === location.href) window.scrollTo({ top: 0 });
    else navigate(a.href);
  }
  document.addEventListener("click", open);
  window.addEventListener("comparae:navigate", change);
  window.addEventListener("hashchange", change);
  window.addEventListener("popstate", change);
  return () => {
    document.removeEventListener("click", open);
    window.removeEventListener("comparae:navigate", change);
    window.removeEventListener("hashchange", change);
    window.removeEventListener("popstate", change);
  };
}

export function setMetadata(route: string) {
  const info = pageInfo(route, catalog);
  document.title = info.title;
  const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  const origin =
    document.querySelector<HTMLMetaElement>('meta[name="site-origin"]')?.content || location.origin;
  const path = publicPath(route);
  const address = pathRoute(path) ? path : "/";
  if (!local && canonical) canonical.href = origin + address;
  for (const [selector, value] of [
    ['name="description"', info.description],
    ['property="og:description"', info.description],
    ['property="og:title"', info.title],
    ['property="og:image"', local || info.image.startsWith("https://") ? info.image : origin + "/" + info.image],
    ['property="og:url"', origin + address],
  ])
    document.querySelector("meta[" + selector + "]")?.setAttribute("content", value);
}
