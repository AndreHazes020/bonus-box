import { useEffect, useMemo, useState } from 'preact/hooks';
import { BRAND } from '../brand';
import { PANTRY, type Aisle } from '../data/ingredients';
import { PRICES } from '../data/prices';
import { RECIPE_BY_ID } from '../data/recipes';
import { STORE_BY_ID, ahBasketUrl } from '../data/stores';
import { amountLabel, dayLabel, euro, list, organicLabel, plural, priceDay } from '../engine/format';
import { absentDiets, alternatives, eligible, plan } from '../engine/plan';
import { compare, notOrganic, type Basket, type Line } from '../engine/price';
import { ALL_STORES, DELIVERY_STORES, decodeState, encodeState, type BoxState } from '../engine/state';
import { AbsentNotice, PriceTag, RecipeMeta, Segmented } from './bits';
import { amend, go, href } from './router';

const AISLES: { id: Aisle; label: string }[] = [
  { id: 'groente', label: 'Groente en fruit' },
  { id: 'zuivel', label: 'Zuivel, eieren en tofu' },
  { id: 'vlees-vis', label: 'Vlees en vis' },
  { id: 'houdbaar', label: 'Houdbaar' },
  { id: 'diepvries', label: 'Diepvries' },
];

type ListKind = 'winkel' | 'los';

/** De lijst als platte tekst, om te kopiëren of te delen. */
function listText(basket: Basket, kind: ListKind): string {
  const storeName = STORE_BY_ID[basket.storeId].name;
  const out = [kind === 'winkel' ? `Boodschappenlijst ${storeName}, prijzen van ${dayLabel(PRICES.date)}` : 'Boodschappenlijst'];
  for (const aisle of AISLES) {
    const lines = basket.lines.filter((l) => l.ing.aisle === aisle.id);
    if (!lines.length) continue;
    out.push('', aisle.label);
    for (const line of lines) {
      out.push(kind === 'winkel' && line.product
        ? `- ${line.packs}x ${line.product.name} (voor ${amountLabel(line.ing, line.need)})`
        : `- ${amountLabel(line.ing, line.need)}`);
    }
  }
  if (kind === 'winkel') out.push('', `Samen ongeveer ${euro(basket.total)}`);
  // In de tekst die je plakt horen gewone spaties.
  return out.join('\n').replace(/\u00a0/g, ' ');
}

/** Kopieert tekst. Lukt dat niet op de nieuwe manier (oude telefoon, browser in een app), dan op de oude. */
async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    document.body.append(area);
    area.select();
    let done = false;
    try {
      done = document.execCommand('copy');
    } catch {
      done = false;
    }
    area.remove();
    return done;
  }
}

/** Vinkjes onthouden zolang het dezelfde box bij dezelfde winkel is. */
function useTicks(boxKey: string): [Set<string>, (id: string) => void] {
  const STORAGE = 'prakkie-vinkjes';
  const read = (): Set<string> => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE) ?? 'null') as { key: string; ids: string[] } | null;
      return new Set(saved && saved.key === boxKey ? saved.ids : []);
    } catch {
      return new Set();
    }
  };
  const [ticks, setTicks] = useState<Set<string>>(read);
  useEffect(() => setTicks(read()), [boxKey]);
  const toggle = (id: string): void => {
    const next = new Set(ticks);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setTicks(next);
    try {
      localStorage.setItem(STORAGE, JSON.stringify({ key: boxKey, ids: [...next] }));
    } catch {
      // Zonder opslag werken de vinkjes gewoon tot je de pagina sluit.
    }
  };
  return [ticks, toggle];
}

function ShoppingLine({ line, kind, organic, storeName, ticked, onToggle }: {
  line: Line; kind: ListKind; organic: boolean; storeName: string; ticked: boolean; onToggle: () => void;
}) {
  const need = amountLabel(line.ing, line.need);
  const inputId = `vink-${line.ing.id}`;
  if (kind === 'los') {
    return (
      <li class={`item${ticked ? ' is-done' : ''}`}>
        <input type="checkbox" id={inputId} checked={ticked} onChange={onToggle} />
        <label class="item__main" for={inputId}><span class="item__name">{need}</span></label>
      </li>
    );
  }
  if (!line.product) {
    return (
      <li class={`item${ticked ? ' is-done' : ''}`}>
        <input type="checkbox" id={inputId} checked={ticked} onChange={onToggle} />
        <div class="item__main">
          <label class="item__name" for={inputId}>{need}</label>
          <span class="item__sub item__sub--alert">Niet gevonden bij {storeName}. Reken op ongeveer {euro(line.cost)}.</span>
        </div>
        <span class="item__price">{euro(line.cost)}</span>
      </li>
    );
  }
  return (
    <li class={`item${ticked ? ' is-done' : ''}`}>
      <input type="checkbox" id={inputId} checked={ticked} onChange={onToggle} aria-label={`${line.packs} keer ${line.product.name}`} />
      <div class="item__main">
        <a class="item__name" href={line.product.url} target="_blank" rel="noopener">
          <span class="item__packs">{line.packs}×</span> {line.product.name}
        </a>
        <span class="item__sub">
          <span>voor {need}</span>
          {line.product.bio && <span class="item__bio">biologisch</span>}
          {organic && !line.product.bio && <span class="item__bio item__bio--none">hier niet biologisch te koop</span>}
        </span>
      </div>
      <span class="item__price">{euro(line.cost)}</span>
    </li>
  );
}

export function Week({ query }: { query: string }) {
  const state = decodeState(query);
  const planned = useMemo(() => (state.recipes.length ? null : plan(state, PRICES)), [query]);
  const recipeIds = state.recipes.length ? state.recipes : planned?.recipeIds ?? [];
  const recipesKey = recipeIds.join('.');

  // De gekozen recepten horen in de link, zodat een gedeelde box morgen dezelfde box is.
  useEffect(() => {
    if (!state.recipes.length && recipeIds.length) amend('/week', query, encodeState({ ...state, recipes: recipeIds }));
  }, [query]);

  const set = (patch: Partial<BoxState>): void => go('/week', encodeState({ ...state, recipes: recipeIds, ...patch }), true);

  const comparison = useMemo(
    () => compare(recipeIds, state.persons, state.organic, state.stores, PRICES),
    [recipesKey, state.persons, state.organic, state.stores.join('.')],
  );
  const plainBest = useMemo(
    () => (state.organic ? compare(recipeIds, state.persons, false, state.stores, PRICES).best : null),
    [recipesKey, state.persons, state.organic, state.stores.join('.')],
  );

  // Per avond de recepten die je ervoor kunt inwisselen. Leeg betekent: voor die avond past er niets anders.
  const swaps = useMemo(() => recipeIds.map((_, index) => alternatives(recipeIds, index, state, PRICES)), [recipesKey, query]);

  const basket = comparison.baskets.find((b) => b.storeId === state.store) ?? comparison.best;
  const [seen, setSeen] = useState<Record<number, string[]>>({});
  const [shown, setShown] = useState<string[]>([]);
  const [kind, setKind] = useState<ListKind>('winkel');
  const [copied, setCopied] = useState('');
  const [ticks, toggleTick] = useTicks(`${basket?.storeId ?? ''}|${recipesKey}|${state.persons}|${state.organic}`);

  const formLink = href('/box', encodeState({ ...state, recipes: [], store: null }));

  if (!recipeIds.length || !basket) {
    return (
      <section class="page">
        <h1>Nog geen box</h1>
        <p class="lead">Voor deze keuzes hebben we geen recepten. Kies een langere kooktijd, twee pannen of meer soorten eten.</p>
        <a class="btn" href={formLink}>Pas je keuzes aan</a>
      </section>
    );
  }

  const store = STORE_BY_ID[basket.storeId];
  const meals = recipeIds.length;
  const pool = eligible(state, PRICES);
  const canSwap = pool.some((r) => !recipeIds.includes(r.id));
  const best = comparison.best;
  const cheapest = comparison.cheapest;
  // Wat bij deze winkel niet biologisch te koop is, terwijl je daar wel om vroeg.
  const plainLines = state.organic ? basket.lines.filter((l) => !l.product?.bio) : [];
  // Soorten eten die je koos, maar die bij deze winkels en keuzes niet in de box kunnen.
  const absent = absentDiets(state, PRICES, state.mode === 'bezorgen' ? DELIVERY_STORES : ALL_STORES)
    .filter((gap) => !recipeIds.some((id) => RECIPE_BY_ID[id].diet === gap.diet));
  const basketUrl = state.mode === 'bezorgen' && basket.storeId === 'ah'
    ? ahBasketUrl(basket.lines.flatMap((l) => (l.product ? [{ link: l.product.link, packs: l.packs }] : [])))
    : null;

  const swap = (index: number): void => {
    const options = swaps[index] ?? [];
    if (!options.length) return;
    const tried = seen[index] ?? [];
    const fresh = options.find((id) => !tried.includes(id));
    setSeen({ ...seen, [index]: fresh ? [...tried, recipeIds[index]] : [recipeIds[index]] });
    const next = recipeIds.slice();
    next[index] = fresh ?? options[0];
    set({ recipes: next });
  };
  // Een ander menu vermijdt alles wat je in dit bezoek al voorbij zag komen. Is alles geweest, dan begint het opnieuw.
  const otherMenu = (): void => {
    let avoid = new Set([...shown, ...recipeIds]);
    if (pool.filter((r) => !avoid.has(r.id)).length < recipeIds.length) avoid = new Set(recipeIds);
    setShown([...avoid]);
    setSeen({});
    set({ recipes: plan(state, PRICES, avoid).recipeIds });
  };

  const flash = (message: string): void => {
    setCopied(message);
    setTimeout(() => setCopied(''), 2500);
  };
  const copy = async (text: string, message: string): Promise<void> => {
    flash((await copyText(text)) ? message : 'Kopiëren lukt hier niet. Selecteer de tekst en kopieer hem zelf.');
  };
  const share = async (): Promise<void> => {
    const text = listText(basket, kind);
    if (navigator.share) {
      try {
        await navigator.share({ title: `Boodschappenlijst ${BRAND}`, text });
      } catch {
        // Delen afgebroken: niets aan de hand.
      }
    } else {
      await copy(text, 'Lijst gekopieerd');
    }
  };

  const leftovers = basket.lines.filter((l) => l.product && l.leftover / l.bought >= 0.15);
  const soon = leftovers.filter((l) => l.ing.keeps !== 'lang');
  const later = leftovers.filter((l) => l.ing.keeps === 'lang');
  const pantry = [...new Set(recipeIds.flatMap((id) => RECIPE_BY_ID[id].pantry))].map((key) => PANTRY[key]);
  const summary = [
    `${plural(meals, 'avond', 'avonden')} voor ${plural(state.persons, 'persoon', 'personen')}`,
    state.organic ? organicLabel(basket) : 'niet biologisch',
    state.mode === 'bezorgen' ? 'laten bezorgen' : 'zelf halen',
  ].join(', ');

  return (
    <div class="page">
      <header class="page__head">
        <h1>Jouw weekbox</h1>
        <p class="lead">{summary}. <a class="textlink" href={formLink}>Aanpassen</a></p>
        <div class="total">
          <PriceTag big amount={basket.total / (state.persons * meals)} label="per persoon per maaltijd" />
          <p class="total__sum">
            <strong>{euro(basket.total)}</strong>{' '}
            <span>voor alles bij {store.name}</span>
          </p>
        </div>
      </header>

      <section class="block">
        <h2>Dit eet je</h2>
        <ol class="menu">
          {recipeIds.map((id, index) => {
            const recipe = RECIPE_BY_ID[id];
            return (
              <li key={id} class="menu__item">
                <div>
                  <a class="menu__title" href={href(`/recept/${id}`, `p=${state.persons}`)}>{recipe.title}</a>
                  <RecipeMeta minutes={recipe.minutes} pans={recipe.pans} diet={recipe.diet} />
                </div>
                {swaps[index]?.length > 0 && (
                  <button type="button" class="btn btn--quiet btn--small" onClick={() => swap(index)} aria-label={`Wissel ${recipe.title} voor een ander recept`}>
                    Wissel
                  </button>
                )}
              </li>
            );
          })}
        </ol>
        {absent.map((gap) => <AbsentNotice key={gap.diet} gap={gap} stores={state.stores} />)}
        {canSwap && <button type="button" class="btn btn--quiet" onClick={otherMenu}>Geef me een ander menu</button>}
        {recipeIds.some((id) => RECIPE_BY_ID[id].diet !== 'vega') && (
          <p class="hint">Vlees en vis staan bovenaan: die eet je het best als eerste.</p>
        )}
      </section>

      <section class="block">
        <h2>{state.organic ? 'Waar is het biologisch het goedkoopst?' : 'Welke winkel is het goedkoopst?'}</h2>
        <ul class="stores">
          {comparison.baskets.map((b) => (
            <li key={b.storeId}>
              <button type="button" class="store" aria-pressed={b === basket} onClick={() => set({ store: b === best ? null : b.storeId })}>
                <span class="store__name">
                  {STORE_BY_ID[b.storeId].name}
                  {b === best && <span class="store__pick">Onze keuze</span>}
                </span>
                <span class="store__note">
                  {state.organic && organicLabel(b)}
                  {state.organic && b.missing > 0 && ', '}
                  {b.missing > 0 && `${b.missing} niet gevonden`}
                </span>
                <span class="store__price">{euro(b.total)}</span>
              </button>
            </li>
          ))}
        </ul>
        {best && cheapest && cheapest !== best && (
          <p class="hint">
            {STORE_BY_ID[cheapest.storeId].name} is {euro(best.total - cheapest.total)} goedkoper,
            maar {state.organic && notOrganic(cheapest) > notOrganic(best)
              ? `daar is ${notOrganic(best) === 0 ? 'niet alles' : 'minder'} biologisch te koop`
              : 'verkoopt niet alles'}.
            Tik op een winkel om die te kiezen.
          </p>
        )}
        {plainBest && (
          <p class="hint">
            Niet biologisch kost dezelfde box {euro(plainBest.total)} bij {STORE_BY_ID[plainBest.storeId].name}.
          </p>
        )}
        <p class="hint">
          Prijzen van {priceDay(PRICES.date)}, uit de open data van Checkjebon. Winkels passen prijzen tussendoor aan
          en aanbiedingen tellen niet mee. Wat je echt betaalt zie je in het mandje of op het schap.
        </p>
      </section>

      <section class="block block--list">
        <h2>{state.mode === 'bezorgen' ? `Bestellen bij ${store.name}` : `Boodschappenlijst voor ${store.name}`}</h2>
        {plainLines.length > 0 && (
          <p class="notice">
            Niet biologisch te koop bij {store.name}: {list(plainLines.map((l) => l.ing.name))}.
            {best && best !== basket && notOrganic(best) === 0 && ` Bij ${STORE_BY_ID[best.storeId].name} is wel alles biologisch.`}
          </p>
        )}
        {basketUrl ? (
          <>
            <a class="btn btn--wide" href={basketUrl} target="_blank" rel="noopener">Zet alles in mijn mandje bij Albert Heijn</a>
            <p class="hint">
              Je mandje opent bij Albert Heijn. Daar kies je een bezorgmoment en reken je af.
              Bezorgkosten van Albert Heijn komen erbij.
            </p>
          </>
        ) : state.mode === 'bezorgen' ? (
          <p>
            Bij {store.name} kunnen we je mandje niet in één keer vullen. Tik een product aan: het opent bij {store.name} en
            daar zet je het in je mandje. Vink hier af wat je gehad hebt.
          </p>
        ) : null}

        <Segmented
          label="Soort lijst" value={kind} onChange={setKind}
          options={[{ value: 'winkel', label: `Producten van ${store.name}` }, { value: 'los', label: 'Zonder merken' }]}
        />
        {kind === 'los' && <p class="hint">Deze lijst werkt in elke winkel, ook op de markt.</p>}

        {AISLES.map((aisle) => {
          const lines = basket.lines.filter((l) => l.ing.aisle === aisle.id);
          if (!lines.length) return null;
          return (
            <div key={aisle.id} class="aisle">
              <h3>{aisle.label}</h3>
              <ul class="items">
                {lines.map((line) => (
                  <ShoppingLine
                    key={line.ing.id} line={line} kind={kind} organic={state.organic} storeName={store.name}
                    ticked={ticks.has(line.ing.id)} onToggle={() => toggleTick(line.ing.id)}
                  />
                ))}
              </ul>
            </div>
          );
        })}
        {kind === 'winkel' && (
          <p class="items__total"><span>Samen</span><strong>{euro(basket.total)}</strong></p>
        )}

        <div class="actions">
          <button type="button" class="btn btn--quiet" onClick={() => copy(listText(basket, kind), 'Lijst gekopieerd')}>Kopieer lijst</button>
          <button type="button" class="btn btn--quiet" onClick={share}>Deel lijst</button>
          <button type="button" class="btn btn--quiet" onClick={() => print()}>Print</button>
        </div>
      </section>

      <section class="block">
        <h2>Zo maak je alles op</h2>
        <p>
          Je eet deze week {Math.round(basket.used * 100)}% op van wat je koopt. De recepten zijn zo gekozen dat ze
          elkaars pakken opmaken.
        </p>
        {soon.length > 0 && (
          <>
            <h3>Dit blijft over en moet snel op</h3>
            <ul class="plain">{soon.map((l) => <li key={l.ing.id}>{amountLabel(l.ing, l.leftover)}</li>)}</ul>
          </>
        )}
        {later.length > 0 && (
          <>
            <h3>Dit blijft over en kun je lang bewaren</h3>
            <ul class="plain">{later.map((l) => <li key={l.ing.id}>{amountLabel(l.ing, l.leftover)}</li>)}</ul>
          </>
        )}
      </section>

      <section class="block">
        <h2>Dit heb je waarschijnlijk in huis</h2>
        <p>Dit zit niet in de prijs. Kijk even of je het hebt.</p>
        <ul class="plain plain--inline">{pantry.map((item) => <li key={item}>{item}</li>)}</ul>
      </section>

      <section class="block block--share">
        <button type="button" class="btn btn--quiet" onClick={() => copy(location.href, 'Link gekopieerd')}>Kopieer de link naar deze box</button>
        <p class="hint">Met de link open je dezelfde box later weer, of stuur je hem naar een huisgenoot.</p>
      </section>

      <p class={`toast${copied ? ' is-on' : ''}`} role="status">{copied}</p>
    </div>
  );
}
