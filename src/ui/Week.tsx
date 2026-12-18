import { useEffect, useMemo, useState } from 'preact/hooks';
import { BRAND } from '../brand';
import { PRICES } from '../data/prices';
import { RECIPE_BY_ID } from '../data/recipes';
import { STORE_BY_ID, ahBasketUrl } from '../data/stores';
import { amountLabel, dayLabel, euro, list, organicLabel, pantryLabel, plural, roughEuro } from '../engine/format';
import { AISLES, PANTRY_LABEL, basketProducts, listText, type ListKind } from '../engine/list';
import { absentDiets, alternatives, eligible, plan } from '../engine/plan';
import { compare, notOrganic, type Product } from '../engine/price';
import { ALL_STORES, DELIVERY_STORES, decodeState, encodeState, type BoxState } from '../engine/state';
import { AbsentNotice, More, PriceTag, RecipeMeta, RecipeTitle, Segmented } from './bits';
import { Icon } from './icons';
import { Prakkie } from './Prakkie';
import { amend, go, href } from './router';

/** Hoeveel winkels je meteen ziet. De rest staat achter "Toon alle winkels". */
const STORES_SHOWN = 3;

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

/** Eén regel van de boodschappenlijst: wat je nodig hebt, en het product dat je er bij deze winkel voor koopt. */
function ShoppingLine({ id, need, product, packs, cost, kind, organic, storeName, ticked, onToggle }: {
  id: string; need: string; product: Product | null; packs: number; cost: number;
  kind: ListKind; organic: boolean; storeName: string; ticked: boolean; onToggle: () => void;
}) {
  const inputId = `vink-${id}`;
  if (kind === 'los') {
    return (
      <li class={`item${ticked ? ' is-done' : ''}`}>
        <input type="checkbox" id={inputId} checked={ticked} onChange={onToggle} />
        <label class="item__main" for={inputId}><span class="item__name">{need}</span></label>
      </li>
    );
  }
  if (!product) {
    return (
      <li class={`item${ticked ? ' is-done' : ''}`}>
        <input type="checkbox" id={inputId} checked={ticked} onChange={onToggle} />
        <div class="item__main">
          <label class="item__name" for={inputId}>{need}</label>
          <span class="item__sub item__sub--alert">Niet gevonden bij {storeName}. Reken op ongeveer {euro(cost)}.</span>
        </div>
        <span class="item__price">{euro(cost)}</span>
      </li>
    );
  }
  return (
    <li class={`item${ticked ? ' is-done' : ''}`}>
      <input type="checkbox" id={inputId} checked={ticked} onChange={onToggle} aria-label={`${packs} keer ${product.name}`} />
      <div class="item__main">
        <a class="item__name" href={product.url} target="_blank" rel="noopener">
          <span class="item__packs">{packs}×</span> {product.name}
        </a>
        <span class="item__sub">
          <span>voor {need}</span>
          {product.bio && <span class="item__bio"><Icon name="vega" /><span class="sr">biologisch</span></span>}
          {organic && !product.bio && <span class="item__bio item__bio--none">niet biologisch te koop</span>}
        </span>
      </div>
      <span class="item__price">{euro(cost)}</span>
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

  // Wat je uit de voorraadkast erbij koopt telt mee in de vergelijking: het gaat om wat je bij de kassa betaalt.
  const comparison = useMemo(
    () => compare(recipeIds, state.persons, state.organic, state.stores, PRICES, state.extras),
    [recipesKey, state.persons, state.organic, state.stores.join('.'), state.extras.join('.')],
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
        <p class="lead">Voor deze keuzes hebben we geen recepten. Kies een langere kooktijd, meer pannen of meer soorten eten.</p>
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
  const plainExtras = state.organic ? basket.extras.filter((l) => !l.product?.bio) : [];
  // Soorten eten die je koos, maar die bij deze winkels en keuzes niet in de box kunnen.
  const absent = absentDiets(state, PRICES, state.mode === 'bezorgen' ? DELIVERY_STORES : ALL_STORES)
    .filter((gap) => !recipeIds.some((id) => RECIPE_BY_ID[id].diet === gap.diet));
  const basketUrl = state.mode === 'bezorgen' && basket.storeId === 'ah' ? ahBasketUrl(basketProducts(basket)) : null;

  // De voorraadkast: wat de winkel verkoopt kun je aantikken, de rest noemen we alleen.
  const addable = basket.pantry.filter((line) => line.product);
  const unsold = basket.pantry.filter((line) => !line.product);
  const added = new Set(basket.extras.map((line) => line.item.id));
  const pantryWorth = basket.pantry.reduce((total, line) => total + line.worth, 0);
  const pantryCost = addable.reduce((total, line) => total + line.cost, 0);
  const toggleExtra = (id: string): void =>
    set({ extras: state.extras.includes(id) ? state.extras.filter((extra) => extra !== id) : [...state.extras, id] });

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
  const text = (): string => listText(basket, kind, store.name, dayLabel(PRICES.date));
  const share = async (): Promise<void> => {
    if (navigator.share) {
      try {
        await navigator.share({ title: `Boodschappenlijst ${BRAND}`, text: text() });
      } catch {
        // Delen afgebroken: niets aan de hand.
      }
    } else {
      await copy(text(), 'Lijst gekopieerd');
    }
  };

  const leftovers = basket.lines.filter((l) => l.product && l.leftover / l.bought >= 0.15);
  const soon = leftovers.filter((l) => l.ing.keeps !== 'lang');
  const later = leftovers.filter((l) => l.ing.keeps === 'lang');
  const summary = [
    `${plural(meals, 'avond', 'avonden')} voor ${plural(state.persons, 'persoon', 'personen')}`,
    state.organic ? organicLabel(basket) : 'niet biologisch',
    state.mode === 'bezorgen' ? 'laten bezorgen' : 'zelf halen',
  ].join(', ');

  const storeRow = (b: typeof basket) => (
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
        <span class="store__price">{euro(b.sum)}</span>
      </button>
    </li>
  );
  // De gekozen winkel staat altijd in beeld, ook als hij niet bij de eerste drie hoort.
  const firstStores = comparison.baskets.slice(0, STORES_SHOWN);
  const moreStores = comparison.baskets.slice(STORES_SHOWN);

  return (
    <div class="page">
      <header class="page__head">
        <h1>Jouw weekbox</h1>
        <p class="lead">{summary}. <a class="textlink" href={formLink}>Aanpassen</a></p>
        <div class="total">
          <PriceTag big amount={basket.total / (state.persons * meals)} label="per persoon per maaltijd" />
          <p class="total__sum">
            <strong>{euro(basket.total)}</strong>{' '}
            <span>bij {store.name}</span>
            {basket.extras.length > 0 && <span class="total__more">met voorraadkast {euro(basket.sum)}</span>}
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
                <Prakkie recipe={recipe} class="menu__art" />
                <div class="menu__text">
                  <a class="menu__title" href={href(`/recept/${id}`, `p=${state.persons}`)}><RecipeTitle title={recipe.title} /></a>
                  <RecipeMeta recipe={recipe} tight />
                </div>
                {swaps[index]?.length > 0 && (
                  <button type="button" class="iconbtn" onClick={() => swap(index)} aria-label={`Wissel ${recipe.title} voor een ander recept`} title="Wissel">
                    <Icon name="wissel" />
                  </button>
                )}
              </li>
            );
          })}
        </ol>
        {absent.map((gap) => <AbsentNotice key={gap.diet} gap={gap} stores={state.stores} />)}
        {canSwap && (
          <div class="actions">
            <button type="button" class="btn btn--quiet" onClick={otherMenu}>Ander menu</button>
            <p class="hint">Of wissel één gerecht met <Icon name="wissel" />.</p>
          </div>
        )}
        {recipeIds.some((id) => RECIPE_BY_ID[id].diet !== 'vega') && (
          <p class="hint">Vlees en vis staan bovenaan: eet die als eerste.</p>
        )}
      </section>

      <section class="block block--pantry">
        <h2>Uit je voorraadkast</h2>
        <p>Dit zit niet in de prijs. Tik aan wat je niet in huis hebt, dan komt het op je lijst.</p>
        <ul class="pantry">
          {addable.map((line) => (
            <li key={line.item.id}>
              <button type="button" class="chip chip--add" aria-pressed={added.has(line.item.id)} onClick={() => toggleExtra(line.item.id)}>
                <Icon name={added.has(line.item.id) ? 'vink' : 'plus'} />
                <span>{pantryLabel(line.item, line.amount)}</span>
                {added.has(line.item.id) && <span class="chip__price">{euro(line.cost)}</span>}
              </button>
            </li>
          ))}
          {unsold.map((line) => (
            <li key={line.item.id}><span class="chip chip--off">{pantryLabel(line.item, line.amount)}</span></li>
          ))}
        </ul>
        {unsold.length > 0 && <p class="hint">Niet te koop bij {store.name}: {list(unsold.map((line) => line.item.name))}.</p>}
        {added.size > 0 ? (
          <p class="pantry__sum" role="status">
            <span><strong>{plural(added.size, 'product', 'producten')} erbij</strong> voor {euro(basket.extrasTotal)}</span>
            <button type="button" class="linkbtn" onClick={() => set({ extras: [] })}>Haal weer weg</button>
          </p>
        ) : (
          <p class="pantry__sum">
            <span>Je gebruikt hier deze week voor ongeveer {roughEuro(Math.max(1, pantryWorth))} van.</span>
            <button type="button" class="linkbtn" onClick={() => set({ extras: addable.map((line) => line.item.id) })}>
              Zet alles erbij voor {euro(pantryCost)}
            </button>
          </p>
        )}
      </section>

      <section class="block block--list">
        <h2>{state.mode === 'bezorgen' ? `Bestellen bij ${store.name}` : `Boodschappenlijst voor ${store.name}`}</h2>

        <ul class="stores">{firstStores.map(storeRow)}</ul>
        {moreStores.length > 0 && (
          <More summary={`Toon alle ${comparison.baskets.length} winkels`} open={moreStores.includes(basket)}>
            <ul class="stores">{moreStores.map(storeRow)}</ul>
          </More>
        )}
        {best && cheapest && cheapest !== best && (
          <p class="hint">
            {STORE_BY_ID[cheapest.storeId].name} is {euro(best.sum - cheapest.sum)} goedkoper,
            maar {state.organic && notOrganic(cheapest) > notOrganic(best)
              ? `daar is ${notOrganic(best) === 0 ? 'niet alles' : 'minder'} biologisch te koop`
              : 'verkoopt niet alles'}.
          </p>
        )}

        {(plainLines.length > 0 || plainExtras.length > 0) && (
          <p class="notice">
            {plainLines.length > 0 && <>Niet biologisch te koop bij {store.name}: {list(plainLines.map((l) => l.ing.name))}.</>}
            {plainLines.length > 0 && best && best !== basket && notOrganic(best) === 0 && ` Bij ${STORE_BY_ID[best.storeId].name} is wel alles biologisch.`}
            {plainLines.length > 0 && plainExtras.length > 0 && ' '}
            {plainExtras.length > 0 && <>Uit de voorraadkast niet biologisch te koop: {list(plainExtras.map((l) => l.item.name))}.</>}
          </p>
        )}
        {basketUrl ? (
          <>
            <a class="btn btn--wide" href={basketUrl} target="_blank" rel="noopener"><Icon name="halen" />Zet alles in mijn mandje</a>
            <p class="hint">Bij Albert Heijn kies je een bezorgmoment en reken je af. Bezorgkosten komen erbij.</p>
          </>
        ) : state.mode === 'bezorgen' ? (
          <p class="hint">
            Tik een product aan: het opent bij {store.name} en daar zet je het in je mandje. Vink hier af wat je gehad hebt.
          </p>
        ) : null}

        <Segmented
          label="Soort lijst" value={kind} onChange={setKind}
          options={[{ value: 'winkel', label: 'Met producten' }, { value: 'los', label: 'Zonder merken' }]}
        />

        {AISLES.map((aisle) => {
          const lines = basket.lines.filter((l) => l.ing.aisle === aisle.id);
          if (!lines.length) return null;
          return (
            <div key={aisle.id} class="aisle">
              <h3>{aisle.label}</h3>
              <ul class="items">
                {lines.map((line) => (
                  <ShoppingLine
                    key={line.ing.id} id={line.ing.id} need={amountLabel(line.ing, line.need)}
                    product={line.product} packs={line.packs} cost={line.cost}
                    kind={kind} organic={state.organic} storeName={store.name}
                    ticked={ticks.has(line.ing.id)} onToggle={() => toggleTick(line.ing.id)}
                  />
                ))}
              </ul>
            </div>
          );
        })}
        {basket.extras.length > 0 && (
          <div class="aisle aisle--pantry">
            <h3>{PANTRY_LABEL}</h3>
            <ul class="items">
              {basket.extras.map((line) => (
                <ShoppingLine
                  key={line.item.id} id={`kast-${line.item.id}`}
                  need={kind === 'los' ? line.item.name : pantryLabel(line.item, line.amount)}
                  product={line.product} packs={line.packs} cost={line.cost}
                  kind={kind} organic={state.organic} storeName={store.name}
                  ticked={ticks.has(`kast-${line.item.id}`)} onToggle={() => toggleTick(`kast-${line.item.id}`)}
                />
              ))}
            </ul>
          </div>
        )}
        {kind === 'winkel' && (
          <div class="sums">
            {basket.extras.length > 0 && (
              <>
                <p><span>Box</span><span>{euro(basket.total)}</span></p>
                <p><span>Voorraadkast</span><span>{euro(basket.extrasTotal)}</span></p>
              </>
            )}
            <p class="items__total"><span>Samen</span><strong>{euro(basket.sum)}</strong></p>
            <p class="hint">Prijzen van {dayLabel(PRICES.date)}, zonder aanbiedingen. Wat je echt betaalt zie je bij de winkel.</p>
          </div>
        )}

        <div class="actions">
          <button type="button" class="btn btn--quiet btn--small" onClick={() => copy(text(), 'Lijst gekopieerd')}><Icon name="kopie" />Kopieer lijst</button>
          <button type="button" class="btn btn--quiet btn--small" onClick={share}><Icon name="deel" />Deel lijst</button>
          <button type="button" class="btn btn--quiet btn--small" onClick={() => print()}><Icon name="print" />Print</button>
        </div>
      </section>

      <section class="block block--rest">
        <p>Je eet {Math.round(basket.used * 100)}% op van wat je koopt.</p>
        <More summary="Bekijk wat overblijft">
          {soon.length > 0 && (
            <>
              <h3>Moet snel op</h3>
              <ul class="plain">{soon.map((l) => <li key={l.ing.id}>{amountLabel(l.ing, l.leftover)}</li>)}</ul>
            </>
          )}
          {later.length > 0 && (
            <>
              <h3>Kun je lang bewaren</h3>
              <ul class="plain">{later.map((l) => <li key={l.ing.id}>{amountLabel(l.ing, l.leftover)}</li>)}</ul>
            </>
          )}
          {leftovers.length === 0 && <p>Er blijft bijna niets over.</p>}
        </More>
        <button type="button" class="btn btn--quiet btn--small" onClick={() => copy(location.href, 'Link gekopieerd')}><Icon name="kopie" />Kopieer de link naar deze box</button>
      </section>

      <p class={`toast${copied ? ' is-on' : ''}`} role="status">{copied}</p>
    </div>
  );
}
