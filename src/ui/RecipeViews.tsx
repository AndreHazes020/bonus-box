import { INGREDIENT_BY_ID, PANTRY } from '../data/ingredients';
import { PRICES } from '../data/prices';
import { RECIPES, RECIPE_BY_ID, SERVES, type Diet } from '../data/recipes';
import { amountLabel, countLabel, list, plural } from '../engine/format';
import { neverOrganic, organicSomewhere } from '../engine/plan';
import { MAX_PERSONS } from '../engine/state';
import { RecipeMeta, Stepper } from './bits';
import { back, go, href } from './router';

const GROUPS: { diet: Diet; title: string }[] = [
  { diet: 'vega', title: 'Vegetarisch' },
  { diet: 'vis', title: 'Met vis' },
  { diet: 'vlees', title: 'Met vlees' },
];

/** Recepten waarvan geen enkele winkel elk product biologisch verkoopt. Die zitten alleen in een box die niet biologisch is. */
const PLAIN = new Set(RECIPES.filter((r) => !organicSomewhere(r, PRICES)).map((r) => r.id));

export function RecipeList() {
  return (
    <div class="page">
      <header class="page__head">
        <h1>Alle recepten</h1>
        <p class="lead">
          {RECIPES.length} recepten voor door de week. Allemaal met minstens 250 gram groente per persoon,
          volkoren granen en zonder bewerkt vlees.
        </p>
        {PLAIN.size > 0 && (
          <p class="hint">
            {plural(RECIPES.length - PLAIN.size, 'recept kan', 'recepten kunnen')} helemaal biologisch.
            Bij de andere {PLAIN.size} staat het erbij: die krijg je alleen als je biologisch uitzet.
          </p>
        )}
      </header>
      {GROUPS.map((group) => (
        <section class="block" key={group.diet}>
          <h2>{group.title}</h2>
          <ul class="menu">
            {RECIPES.filter((r) => r.diet === group.diet).map((recipe) => (
              <li key={recipe.id} class="menu__item">
                <div>
                  <a class="menu__title" href={href(`/recept/${recipe.id}`)}>{recipe.title}</a>
                  <RecipeMeta minutes={recipe.minutes} pans={recipe.pans} diet={recipe.diet} plain={PLAIN.has(recipe.id)} />
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <a class="btn" href={href('/box')}>Stel je weekbox samen</a>
    </div>
  );
}

export function RecipePage({ id, query }: { id: string; query: string }) {
  const recipe = RECIPE_BY_ID[id];
  if (!recipe) {
    return (
      <div class="page">
        <h1>Dit recept bestaat niet (meer)</h1>
        <p class="lead">De receptenset verandert af en toe. Kijk bij de recepten van nu.</p>
        <a class="btn" href={href('/recepten')}>Naar alle recepten</a>
      </div>
    );
  }
  const asked = Number(new URLSearchParams(query).get('p'));
  const persons = Number.isInteger(asked) && asked >= 1 && asked <= MAX_PERSONS ? asked : SERVES;
  const factor = persons / SERVES;
  const never = PLAIN.has(id) ? neverOrganic(recipe, PRICES).map((ingId) => INGREDIENT_BY_ID[ingId].name) : [];

  return (
    <article class="page recipe">
      <header class="page__head">
        <button type="button" class="back" onClick={() => back('/recepten')}>Terug</button>
        <h1>{recipe.title}</h1>
        <RecipeMeta minutes={recipe.minutes} pans={recipe.pans} diet={recipe.diet} plain={PLAIN.has(id)} />
        {PLAIN.has(id) && (
          <p class="hint">
            {never.length ? `Niet biologisch te koop: ${list(never)}.` : 'Geen winkel verkoopt elk product voor dit recept biologisch.'}
            {' '}Dit recept krijg je alleen in je box als je biologisch uitzet.
          </p>
        )}
      </header>

      <section class="block">
        <div class="recipe__persons">
          <h2>Dit heb je nodig</h2>
          <Stepper label="Aantal personen" value={persons} min={1} max={MAX_PERSONS} onChange={(p) => go(`/recept/${id}`, `p=${p}`, true)} />
        </div>
        <p class="hint">Voor {persons === 1 ? '1 persoon' : `${persons} personen`}.</p>
        <ul class="plain">
          {recipe.ingredients.map(([ingId, qty]) => (
            <li key={ingId}>{amountLabel(INGREDIENT_BY_ID[ingId], qty * factor)}</li>
          ))}
        </ul>
        <h3>Uit de voorraadkast</h3>
        <ul class="plain plain--inline">{recipe.pantry.map((key) => <li key={key}>{PANTRY[key]}</li>)}</ul>
      </section>

      <section class="block">
        <h2>Zo maak je het</h2>
        {persons !== SERVES && (
          <p class="notice">
            De hoeveelheden water en kruiden in de stappen zijn voor {SERVES} personen. Neem voor {persons === 1 ? '1 persoon' : `${persons} personen`} ongeveer {countLabel(Math.round(factor * 2) / 2)} keer zoveel.
          </p>
        )}
        <ol class="method">{recipe.steps.map((step) => <li key={step}>{step}</li>)}</ol>
      </section>
    </article>
  );
}
