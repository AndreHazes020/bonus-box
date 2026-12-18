import { useEffect, useState } from 'preact/hooks';
import { PRICES } from '../data/prices';
import type { Diet } from '../data/recipes';
import { STORE_BY_ID } from '../data/stores';
import { exampleFor } from '../engine/example';
import { euro, list, plural, roughEuro } from '../engine/format';
import { absentDiets, capacity, plan } from '../engine/plan';
import { compare, notOrganic, type Basket } from '../engine/price';
import {
  ALL_DIETS, ALL_STORES, DELIVERY_STORES, MAX_DINNERS, MAX_PERSONS, MINUTE_OPTIONS, PAN_OPTIONS, decodeState, encodeState,
  type BoxState, type Mode,
} from '../engine/state';
import { AbsentNotice, Chip, DIET_LABEL, Segmented, Stepper, Switch, chosenStores } from './bits';
import { example } from './example';
import { go } from './router';

/** De winkels waar je bij bezorgen of halen uit kunt kiezen. */
const storesFor = (mode: Mode): string[] => (mode === 'bezorgen' ? DELIVERY_STORES : ALL_STORES);

interface Outcome {
  /** De keuzes waar deze uitkomst bij hoort. */
  query: string;
  recipeIds: string[];
  best: Basket | null;
  /**
   * Wat de box kost als je de biologisch-schakelaar omzet. Komt iets later dan de rest:
   * tot die tijd `undefined`, en `null` als er voor die keuze geen box is.
   */
  otherTotal?: number | null;
}

/** De recepten voor deze keuzes. De keuzes waar bijna iedereen mee begint zijn bij het bouwen van de site al uitgerekend. */
function recipesFor(state: BoxState): string[] {
  return exampleFor(state, example()) ?? plan(state, PRICES).recipeIds;
}

function outcomeFor(state: BoxState, query: string): Outcome {
  const recipeIds = recipesFor(state);
  return { query, recipeIds, best: compare(recipeIds, state.persons, state.organic, state.stores, PRICES).best };
}

/**
 * Rekent de box uit bij de keuzes in het formulier. Dat kost op een trage telefoon
 * een paar tienden van een seconde, dus het gebeurt pas als je even niets aanraakt:
 * de knoppen reageren meteen, het bedrag volgt.
 */
function useOutcome(state: BoxState, query: string): { outcome: Outcome | null; busy: boolean } {
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  useEffect(() => {
    let later: ReturnType<typeof setTimeout> | undefined;
    const first = setTimeout(() => {
      const now = outcomeFor(state, query);
      setOutcome(now);
      // Daarna pas het prijsverschil met de andere stand van de biologisch-schakelaar.
      later = setTimeout(() => {
        const flipped = { ...state, organic: !state.organic };
        setOutcome({ ...now, otherTotal: outcomeFor(flipped, '').best?.total ?? null });
      }, 80);
    }, outcome ? 140 : 0);
    return () => {
      clearTimeout(first);
      clearTimeout(later);
    };
  }, [query]);

  return { outcome, busy: outcome?.query !== query };
}

/** Het bestelformulier: de keuzes waar de box uit volgt. */
export function BoxForm({ query }: { query: string }) {
  const state = decodeState(query);
  // Elke keuze begint een nieuwe box: de planner kiest opnieuw recepten en de goedkoopste winkel.
  const set = (patch: Partial<BoxState>): void =>
    go('/box', encodeState({ ...state, ...patch, recipes: [], store: null }), true);

  const { outcome, busy } = useOutcome(state, query);
  const fits = capacity(state, PRICES);
  const meals = Math.min(state.dinners, fits);
  // Ligt het aan biologisch dat er weinig recepten passen? Een box komt van één winkel, en niet elke winkel heeft alles biologisch.
  const organicLimits = state.organic && capacity({ ...state, organic: false }, PRICES) > fits;
  const best = outcome?.best ?? null;
  const storesOnOffer = storesFor(state.mode);
  const difference = !busy && best && typeof outcome?.otherTotal === 'number' ? Math.abs(outcome.otherTotal - best.total) : null;
  // Soorten eten die je koos, maar die bij deze winkels en keuzes niet in de box kunnen.
  const absent = meals > 0 ? absentDiets(state, PRICES, storesOnOffer) : [];

  const toggleDiet = (diet: Diet): void => {
    const next = state.diets.includes(diet) ? state.diets.filter((d) => d !== diet) : ALL_DIETS.filter((d) => d === diet || state.diets.includes(d));
    if (next.length) set({ diets: next });
  };
  const toggleStore = (id: string): void => {
    const next = state.stores.includes(id) ? state.stores.filter((s) => s !== id) : storesOnOffer.filter((s) => s === id || state.stores.includes(s));
    if (next.length) set({ stores: next });
  };
  const setMode = (mode: Mode): void => set({ mode, stores: storesFor(mode) });

  const dietHint = state.diets.length === 1
    ? state.diets[0] === 'vega' ? 'Vega is het goedkoopst. Tik vis of vlees aan als je dat erbij wilt.' : 'Meer dan één mag. Met vega erbij wordt je box goedkoper.'
    : state.dinners >= state.diets.length
      ? 'Van elke soort die je kiest komt er minstens één gerecht in je box. De rest is wat het goedkoopst is, en dat is vaak vega.'
      : 'Voor zo weinig avonden kiezen we wat het goedkoopst is.';

  const about = difference === null || difference < 0.5 ? '' : roughEuro(difference);
  const organicHint = state.organic
    ? [
      !busy && best && notOrganic(best) === 0 ? 'Elk product in je box is biologisch.' : '',
      about ? `Niet biologisch scheelt ongeveer ${about}.` : '',
    ].filter(Boolean).join(' ')
    : about ? `Alles biologisch kost ongeveer ${about} meer.` : '';

  const moreChoice = `${organicLimits && state.stores.length < storesOnOffer.length ? 'Zet er een winkel bij, of kies' : 'Kies'} een langere kooktijd, meer pannen of meer soorten eten voor meer keus.`;

  return (
    <form
      class="form"
      onSubmit={(event) => {
        event.preventDefault();
        // Is het rekenen nog bezig, dan rekent de volgende pagina de box zelf uit.
        if (meals) go('/week', encodeState({ ...state, recipes: !busy && outcome ? outcome.recipeIds : [] }));
      }}
    >
      <div class="form__fields">
        <h1>Stel je weekbox samen</h1>
        <p class="lead">Een paar keuzes en je weet wat je eet en wat het kost.</p>

        <fieldset class="field field--row">
          <legend>Voor hoeveel personen kook je?</legend>
          <Stepper label="Aantal personen" value={state.persons} min={1} max={MAX_PERSONS} onChange={(persons) => set({ persons })} />
        </fieldset>

        <fieldset class="field field--row">
          <legend>Hoeveel avonden wil je eten?</legend>
          <Stepper label="Aantal avonden" value={state.dinners} min={1} max={MAX_DINNERS} onChange={(dinners) => set({ dinners })} />
        </fieldset>

        <fieldset class="field">
          <legend>Wat eet je?</legend>
          <div class="chips">
            {ALL_DIETS.map((diet) => (
              <Chip key={diet} pressed={state.diets.includes(diet)} onToggle={() => toggleDiet(diet)}>{DIET_LABEL[diet]}</Chip>
            ))}
          </div>
          <p class="hint">{dietHint}</p>
          {absent.map((gap) => <AbsentNotice key={gap.diet} gap={gap} stores={state.stores} />)}
        </fieldset>

        <fieldset class="field">
          <legend>Hoe lang wil je hooguit koken?</legend>
          <Segmented
            label="Kooktijd" value={state.maxMinutes}
            options={MINUTE_OPTIONS.map((m) => ({ value: m, label: `${m} min` }))}
            onChange={(maxMinutes) => set({ maxMinutes })}
          />
        </fieldset>

        <fieldset class="field">
          <legend>Hoeveel pannen wil je hooguit afwassen?</legend>
          <Segmented
            label="Aantal pannen" value={state.maxPans}
            options={PAN_OPTIONS.map((n) => ({ value: n, label: n === 1 ? '1 pan' : `${n} pannen` }))}
            onChange={(maxPans) => set({ maxPans })}
          />
        </fieldset>

        <fieldset class="field">
          <legend>Heb je een oven?</legend>
          <Switch
            checked={state.oven} onChange={(oven) => set({ oven })}
            label="Recepten uit de oven mogen" hint={state.oven ? undefined : 'Je krijgt alleen recepten van het fornuis.'}
          />
        </fieldset>

        <fieldset class="field">
          <legend>Biologisch?</legend>
          <Switch
            checked={state.organic} onChange={(organic) => set({ organic })}
            label="Alles biologisch" hint={organicHint || undefined}
          />
        </fieldset>

        <fieldset class="field">
          <legend>Laten bezorgen of zelf halen?</legend>
          <div class="choices" role="radiogroup" aria-label="Bezorgen of halen">
            <button type="button" role="radio" class="choice" aria-checked={state.mode === 'bezorgen'} onClick={() => setMode('bezorgen')}>
              <strong>Laten bezorgen</strong>
              <span>Je zet de boodschappen in je mandje bij de supermarkt en rekent daar af.</span>
            </button>
            <button type="button" role="radio" class="choice" aria-checked={state.mode === 'halen'} onClick={() => setMode('halen')}>
              <strong>Zelf halen</strong>
              <span>Je krijgt een boodschappenlijst om af te vinken in de winkel.</span>
            </button>
          </div>
          <p class="field__sub">Welke winkels doen mee?</p>
          <div class="chips">
            {storesOnOffer.map((id) => (
              <Chip key={id} pressed={state.stores.includes(id)} onToggle={() => toggleStore(id)}>{STORE_BY_ID[id].name}</Chip>
            ))}
          </div>
          <p class="hint">
            {state.mode === 'bezorgen'
              ? 'Zet een winkel uit als die niet bij jou bezorgt. Bezorgkosten van de supermarkt komen er nog bij.'
              : 'Laat aan staan wat bij jou in de buurt zit. Ga je naar een andere winkel, dan kun je de lijst zonder merken gebruiken.'}
          </p>
        </fieldset>

        {meals < state.dinners && (
          <p class="notice" role="status">
            {meals === 0
              ? organicLimits ? `Voor deze keuzes kunnen we bij ${chosenStores(state.stores)} geen recept helemaal biologisch maken.` : 'Voor deze keuzes hebben we geen recepten.'
              : `${organicLimits ? `Helemaal biologisch hebben we voor deze keuzes bij ${chosenStores(state.stores)}` : 'Voor deze keuzes hebben we'} ${plural(fits, 'recept', 'recepten')}, dus je box krijgt ${plural(meals, 'avond', 'avonden')}.`}
            {' '}{moreChoice}
          </p>
        )}
      </div>

      <div class="orderbar">
        <div class={`orderbar__inner${busy ? ' is-busy' : ''}`}>
          {meals === 0 ? (
            <p class="orderbar__sum" role="status"><span>Nog geen box voor deze keuzes.</span></p>
          ) : best && outcome ? (
            <p class="orderbar__sum" role="status">
              <strong>{euro(best.total)}</strong>{' '}
              {busy ? <span>Even rekenen…</span> : (
                <>
                  <span>
                    bij {STORE_BY_ID[best.storeId].name}
                    {absent.length > 0 && `, zonder ${list(absent.map((gap) => DIET_LABEL[gap.diet].toLowerCase()))}`}
                  </span>{' '}
                  <span class="orderbar__meal">{euro(best.total / (state.persons * outcome.recipeIds.length))} per persoon per maaltijd</span>
                </>
              )}
            </p>
          ) : (
            <p class="orderbar__sum" role="status"><span>Even rekenen…</span></p>
          )}
          <button type="submit" class="btn" disabled={!meals}>Bekijk mijn box</button>
        </div>
      </div>
    </form>
  );
}
