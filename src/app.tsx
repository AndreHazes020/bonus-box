import { BRAND, REPO_URL } from './brand';
import { PRICES } from './data/prices';
import { priceDay } from './engine/format';
import { BoxForm } from './ui/BoxForm';
import { Home } from './ui/Home';
import { RecipeList, RecipePage } from './ui/RecipeViews';
import { href, useRoute } from './ui/router';
import { Week } from './ui/Week';

export function App() {
  const route = useRoute();
  const recipeId = /^\/recept\/([a-z0-9-]+)$/.exec(route.path)?.[1];

  let page;
  if (route.path === '/box') page = <BoxForm query={route.query} />;
  else if (route.path === '/week') page = <Week query={route.query} />;
  else if (route.path === '/recepten') page = <RecipeList />;
  else if (recipeId) page = <RecipePage id={recipeId} query={route.query} />;
  else page = <Home />;
  // Alleen de homepage gebruikt op een groot scherm de volle breedte.
  const wide = page.type === Home;

  return (
    <>
      <a class="skip" href="#inhoud" onClick={(e) => { e.preventDefault(); document.getElementById('inhoud')?.focus(); }}>Naar de inhoud</a>
      <header class={`top${wide ? ' top--wide' : ''}`}>
        <a class="wordmark" href={href('/')} aria-label={`${BRAND}, naar de homepage`}>
          <span>Prakkie</span> <small>voor een</small> <span>Prikkie</span>
        </a>
        <nav class="top__nav" aria-label="Hoofdmenu">
          <a class="top__link" href={href('/recepten')}>Recepten</a>
          {route.path !== '/box' && <a class="btn btn--small" href={href('/box')}>Stel je box samen</a>}
        </nav>
      </header>
      <main id="inhoud" tabIndex={-1}>{page}</main>
      <footer class={`foot${wide ? ' foot--wide' : ''}`}>
        <p>
          {BRAND} is niet verbonden aan Albert Heijn, Jumbo, PLUS of een andere supermarkt.
          Prijzen van {priceDay(PRICES.date)}, uit de open data van{' '}
          <a href="https://www.checkjebon.nl" target="_blank" rel="noopener">Checkjebon</a>.
        </p>
        <p>
          <a href={href('/recepten')}>Alle recepten</a>
          <a href={REPO_URL} target="_blank" rel="noopener">Code en recepten op GitHub</a>
        </p>
      </footer>
    </>
  );
}
