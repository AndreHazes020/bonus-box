import { useEffect, useState } from 'preact/hooks';

export interface Route {
  path: string;
  query: string;
}

function parse(hash: string): Route {
  const raw = hash.replace(/^#/, '') || '/';
  const cut = raw.indexOf('?');
  return cut < 0 ? { path: raw, query: '' } : { path: raw.slice(0, cut), query: raw.slice(cut + 1) };
}

export const href = (path: string, query = ''): string => `#${path}${query ? `?${query}` : ''}`;

/** Waar je op elke pagina was gebleven, zodat "terug" je daar weer neerzet. */
const scrolled = new Map<string, number>();
/** De volgende paginawissel komt van een link of knop op de pagina, niet van terug of vooruit. */
let forward = false;
/** Hoeveel pagina's je binnen de site verder bent gegaan: zoveel keer kun je veilig terug. */
let depth = 0;

function leave(): void {
  scrolled.set(parse(location.hash).path, scrollY);
  forward = true;
}

/** Gaat naar een andere pagina. Met `replace` komt er geen stap bij in de geschiedenis. */
export function go(path: string, query = '', replace = false): void {
  const target = href(path, query);
  if (target === location.hash) return;
  if (replace) {
    history.replaceState(null, '', target);
    dispatchEvent(new HashChangeEvent('hashchange'));
  } else {
    leave();
    location.hash = target;
  }
}

/**
 * Werkt de link van een pagina bij zonder stap in de geschiedenis, bijvoorbeeld om de gekozen
 * recepten erin te zetten. Ben je intussen al doorgeklikt, dan gebeurt er niets: anders
 * zou je teruggestuurd worden naar de pagina die je net verliet.
 */
export function amend(path: string, from: string, to: string): void {
  const now = parse(location.hash);
  if (now.path === path && now.query === from) go(path, to, true);
}

/** Terug naar de vorige pagina van de site, of naar `fallback` als je hier rechtstreeks binnenkwam. */
export function back(fallback: string): void {
  if (depth > 0) history.back();
  else go(fallback);
}

/** De huidige pagina. Een nieuwe pagina begint bovenaan; met terug kom je uit waar je was. */
export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parse(location.hash));
  useEffect(() => {
    let lastPath = route.path;
    history.scrollRestoration = 'manual';

    const onChange = (): void => {
      const next = parse(location.hash);
      if (next.path !== lastPath) {
        const top = forward ? 0 : scrolled.get(next.path) ?? 0;
        depth = forward ? depth + 1 : Math.max(0, depth - 1);
        // Eerst de nieuwe pagina tekenen, dan pas scrollen: anders is hij nog niet lang genoeg.
        requestAnimationFrame(() => scrollTo(0, top));
      }
      forward = false;
      lastPath = next.path;
      setRoute(next);
    };
    const onClick = (event: MouseEvent): void => {
      // Met ctrl of cmd opent de link in een ander tabblad: dan gaat deze pagina nergens heen.
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = (event.target as Element | null)?.closest?.('a[href^="#/"]');
      if (link && link.getAttribute('href') !== location.hash && !link.hasAttribute('target')) leave();
    };

    addEventListener('hashchange', onChange);
    document.addEventListener('click', onClick);
    return () => {
      removeEventListener('hashchange', onChange);
      document.removeEventListener('click', onClick);
    };
  }, []);
  return route;
}

export function scrollToId(id: string): void {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.getElementById(id)?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
}
