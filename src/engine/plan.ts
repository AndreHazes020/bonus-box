import { RECIPES, type Base, type Diet, type Recipe } from '../data/recipes';
import { needsOf, notOrganic, quote, type PriceData, type Quote } from './price';

/** Wat iemand in het formulier kiest. */
export interface Prefs {
  persons: number;
  dinners: number;
  diets: Diet[];
  maxMinutes: number;
  maxPans: number;
  organic: boolean;
  stores: string[];
}

/** Is elk ingrediënt van dit recept bij deze winkel biologisch te koop? */
export function allOrganic(recipe: Recipe, storeId: string, prices: PriceData): boolean {
  const items = prices.stores[storeId]?.items;
  if (!items) return false;
  return recipe.ingredients.every(([id]) => items[id]?.some((cand) => cand[4] === 1));
}

/** Is er een winkel waar dit recept helemaal biologisch kan? */
export function organicSomewhere(recipe: Recipe, prices: PriceData): boolean {
  return Object.keys(prices.stores).some((storeId) => allOrganic(recipe, storeId, prices));
}

/** De ingrediënten van een recept die bij geen enkele winkel biologisch te koop zijn. */
export function neverOrganic(recipe: Recipe, prices: PriceData): string[] {
  const stores = Object.values(prices.stores);
  return recipe.ingredients.map(([id]) => id).filter((id) => !stores.some((s) => s.items[id]?.some((cand) => cand[4] === 1)));
}

/**
 * De recepten waar we voor één winkel uit kiezen. Kies je biologisch, dan zijn dat
 * alleen recepten waarvan die winkel elk product biologisch verkoopt: zo is een box
 * ook echt helemaal biologisch.
 */
function poolAt(storeId: string, prefs: Prefs, prices: PriceData): Recipe[] {
  if (!prices.stores[storeId]) return [];
  return RECIPES.filter((r) =>
    prefs.diets.includes(r.diet) && r.minutes <= prefs.maxMinutes && r.pans <= prefs.maxPans
    && (!prefs.organic || allOrganic(r, storeId, prices)));
}

/** De recepten die binnen de wensen passen bij minstens één van de gekozen winkels. */
export function eligible(prefs: Prefs, prices: PriceData): Recipe[] {
  const found = new Set<Recipe>();
  for (const storeId of prefs.stores) for (const r of poolAt(storeId, prefs, prices)) found.add(r);
  return RECIPES.filter((r) => found.has(r));
}

/** Hoeveel avonden we hooguit kunnen vullen. Een box komt van één winkel, dus de ruimste winkel telt. */
export function capacity(prefs: Prefs, prices: PriceData): number {
  return Math.max(0, ...prefs.stores.map((storeId) => poolAt(storeId, prefs, prices).length));
}

/** Een soort eten die je koos, maar die bij deze keuzes in geen enkele box kan. */
export interface Absent {
  diet: Diet;
  /** Er zijn wel recepten voor, maar bij jouw winkels kunnen die niet helemaal biologisch. */
  organic: boolean;
  /** Winkels die je niet koos, waar het wel kan. */
  possibleAt: string[];
}

/**
 * Zegt welke gekozen soorten eten bij geen van de gekozen winkels kunnen en waar dat aan
 * ligt, zodat niemand om vis vraagt en zonder uitleg een box zonder vis krijgt. `offer`
 * zijn de winkels waar je uit kunt kiezen.
 */
export function absentDiets(prefs: Prefs, prices: PriceData, offer: readonly string[]): Absent[] {
  const has = (diet: Diet, wishes: Prefs): boolean => eligible(wishes, prices).some((r) => r.diet === diet);
  return prefs.diets.filter((diet) => !has(diet, prefs)).map((diet) => ({
    diet,
    organic: prefs.organic && has(diet, { ...prefs, organic: false }),
    possibleAt: offer.filter((storeId) => !prefs.stores.includes(storeId) && has(diet, { ...prefs, stores: [storeId] })),
  }));
}

const count = <T>(items: T[], test: (item: T) => boolean): number => items.reduce((n, item) => n + (test(item) ? 1 : 0), 0);

/**
 * Strafpunten voor een eenzijdige week. Geen harde regels: als iemand alleen snelle
 * visgerechten wil, moet er nog steeds een box uit komen.
 */
export function varietyPenalty(set: Recipe[], prefs: Prefs, target: number): number {
  let points = 0;
  const slotsLeft = Math.max(0, target - set.length);
  const diets = prefs.diets;

  if (diets.length > 1) {
    const share = diets.includes('vega') ? 0.4 : 0.6;
    const cap = Math.ceil(target * share);
    let shortfall = 0;
    for (const diet of diets) {
      const n = count(set, (r) => r.diet === diet);
      if (diet !== 'vega' && n > cap) points += n - cap;
      if (target >= diets.length && n === 0) shortfall += 1;
    }
    points += Math.max(0, shortfall - slotsLeft);
  }

  const baseCap = target <= 3 ? 1 : 2;
  const bases: Base[] = ['pasta', 'rijst', 'aardappel', 'couscous', 'brood'];
  for (const base of bases) {
    const allowed = base === 'aardappel' ? baseCap + 1 : baseCap;
    points += Math.max(0, count(set, (r) => r.base === base) - allowed);
  }

  const families = new Map<string, number>();
  for (const r of set) families.set(r.family, (families.get(r.family) ?? 0) + 1);
  for (const [family, n] of families) {
    const allowed = family === 'curry' && target >= 6 ? 2 : 1;
    points += Math.max(0, n - allowed);
  }
  return points;
}

// Dit eet je niet elke dag opnieuw met plezier, al is het nog zo zuinig. De rest (ui, tomaat, rijst) valt niet op.
const STAPLES = new Set(['ui', 'knoflook', 'tomatenblokjes', 'eieren', 'aardappelen', 'rijst', 'pasta', 'couscous', 'yoghurt', 'citroen', 'kokosmelk']);

/** Hoe vaak dezelfde groente, peulvrucht, vis of kaas vaker dan twee keer terugkomt. */
export function repeats(set: Recipe[]): number {
  const seen = new Map<string, number>();
  for (const r of set) {
    for (const [id] of r.ingredients) if (!STAPLES.has(id)) seen.set(id, (seen.get(id) ?? 0) + 1);
  }
  let extra = 0;
  for (const n of seen.values()) extra += Math.max(0, n - 2);
  return extra;
}

/** Zo zwaar telt een recept dat je bij "ander menu" al gezien hebt: zwaarder dan elk prijsverschil, lichter dan een eenzijdige week. */
const SEEN = 50;
/** Zo zwaar telt een product dat niet biologisch is als je biologisch kiest: zwaarder dan al het andere. */
const NOT_ORGANIC = 150;

/** Wat een bon de planner "kost": het bedrag, plus een toeslag voor wat je weggooit en wat de winkel niet heeft. */
function worth(bill: Quote, organic: boolean): number {
  return bill.total + 0.5 * bill.waste + 4 * bill.missing + (organic ? NOT_ORGANIC * notOrganic(bill) : 0);
}

/** Toeslag voor drie keer hetzelfde in één week en voor recepten die je al zag. */
function taste(set: Recipe[], prefs: Prefs, avoid?: ReadonlySet<string>): number {
  const seen = avoid ? count(set, (r) => avoid.has(r.id)) : 0;
  return repeats(set) * (1.5 + 0.5 * prefs.persons) + SEEN * seen;
}

/** Wat een menu bij één winkel "kost" voor de planner. */
function scoreAt(storeId: string, set: Recipe[], prefs: Prefs, prices: PriceData, avoid?: ReadonlySet<string>): number {
  if (!set.length) return 0;
  const needs = needsOf(set.map((r) => r.id), prefs.persons);
  return worth(quote(storeId, needs, prefs.organic, prices), prefs.organic) + taste(set, prefs, avoid);
}

/** Wat een menu "kost" bij de winkel waar het voor de planner het best uitkomt. */
export function score(set: Recipe[], prefs: Prefs, prices: PriceData, avoid?: ReadonlySet<string>): number {
  if (!set.length) return 0;
  const needs = needsOf(set.map((r) => r.id), prefs.persons);
  let best = Infinity;
  for (const storeId of prefs.stores) {
    if (prices.stores[storeId]) best = Math.min(best, worth(quote(storeId, needs, prefs.organic, prices), prefs.organic));
  }
  return (best === Infinity ? 0 : best) + taste(set, prefs, avoid);
}

const PENALTY = 100;
/** Zoveel keer zoeken we hooguit opnieuw vanaf een willekeurige week. */
const MAX_STARTS = 16;
/** Komt de beste week zo vaak terug, dan zoeken we niet verder. */
const ENOUGH_HITS = 4;

export interface Plan {
  recipeIds: string[];
  /** Hoeveel avonden we niet konden vullen omdat er te weinig recepten bij de wensen passen. */
  short: number;
}

/** Herhaalbare "dobbelsteen": dezelfde wensen geven altijd dezelfde box. */
function dice(): () => number {
  let state = 2654435761;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/**
 * Stelt de box samen: de goedkoopste afwisselende week waarin pakken zo goed mogelijk opgaan.
 *
 * Een box komt van één winkel. We zoeken daarom per winkel de beste week uit wat die
 * winkel kan leveren, en houden de winkel over waar dat het best uitpakt. Wie de
 * meeste avonden kan vullen gaat voor.
 *
 * Met `avoid` vraag je om een ander menu: recepten die je al zag komen alleen terug
 * als er niets anders past.
 */
export function plan(prefs: Prefs, prices: PriceData, avoid?: ReadonlySet<string>): Plan {
  let best: Found | null = null;
  for (const storeId of prefs.stores) {
    if (!prices.stores[storeId]) continue;
    const found = planAt(storeId, prefs, prices, avoid);
    if (!best || found.recipes.length > best.recipes.length
      || (found.recipes.length === best.recipes.length && found.value < best.value - 1e-6)) best = found;
  }
  const chosen = best?.recipes ?? [];
  return { recipeIds: orderForWeek(chosen).map((r) => r.id), short: prefs.dinners - chosen.length };
}

interface Found {
  recipes: Recipe[];
  value: number;
}

/**
 * De beste week bij één winkel.
 *
 * Vanaf één startpunt recepten ruilen is niet genoeg: twee recepten die samen een pak
 * gehakt opmaken blijven dan zitten, ook als twee andere samen goedkoper zijn. Daarom
 * zoeken we vanaf meer startpunten en houden we de beste week die we tegenkomen.
 */
function planAt(storeId: string, prefs: Prefs, prices: PriceData, avoid?: ReadonlySet<string>): Found {
  const pool = poolAt(storeId, prefs, prices);
  const target = Math.min(prefs.dinners, pool.length);

  // Dezelfde week komt bij het zoeken vaak terug: reken hem maar één keer door.
  const known = new Map<string, number>();
  const value = (set: Recipe[]): number => {
    const key = set.map((r) => r.id).sort().join(' ');
    let v = known.get(key);
    if (v === undefined) {
      v = scoreAt(storeId, set, prefs, prices, avoid) + PENALTY * varietyPenalty(set, prefs, target);
      known.set(key, v);
    }
    return v;
  };
  if (target === pool.length) return { recipes: pool, value: value(pool) };

  /** Ruilt recepten om tot geen enkele ruil de week nog goedkoper of gevarieerder maakt. */
  const improve = (chosen: Recipe[]): number => {
    let current = value(chosen);
    for (let round = 0; round < 20; round++) {
      let improved = false;
      for (let i = 0; i < chosen.length; i++) {
        for (const r of pool) {
          if (chosen.includes(r)) continue;
          const trial = chosen.slice();
          trial[i] = r;
          const v = value(trial);
          if (v < current - 1e-6) {
            chosen[i] = r;
            current = v;
            improved = true;
          }
        }
      }
      if (!improved) break;
    }
    return current;
  };

  // Eerste startpunt: telkens het recept erbij dat de bon het minst duurder maakt.
  let best: Recipe[] = [];
  while (best.length < target) {
    let pick: Recipe | null = null;
    let pickValue = Infinity;
    for (const r of pool) {
      if (best.includes(r)) continue;
      const v = value([...best, r]);
      if (v < pickValue) {
        pick = r;
        pickValue = v;
      }
    }
    if (!pick) break;
    best.push(pick);
  }
  let bestValue = improve(best);

  // Daarna willekeurige weken als startpunt, tot dezelfde beste week vaak genoeg terugkomt.
  const roll = dice();
  let hits = 1;
  for (let start = 1; start < MAX_STARTS && hits < ENOUGH_HITS; start++) {
    const rest = pool.slice();
    const trial: Recipe[] = [];
    while (trial.length < target) trial.push(rest.splice(Math.floor(roll() * rest.length), 1)[0]);
    const v = improve(trial);
    if (v < bestValue - 1e-6) {
      best = trial;
      bestValue = v;
      hits = 1;
    } else if (v < bestValue + 1e-6) {
      hits += 1;
    }
  }

  return { recipes: best, value: bestValue };
}

/** Vis en vers vlees eerst, want dat blijft het kortst goed. */
function orderForWeek(set: Recipe[]): Recipe[] {
  const rank = (r: Recipe): number => (r.diet === 'vlees' ? 0 : r.diet === 'vis' ? 1 : 2);
  return set.slice().sort((a, b) => rank(a) - rank(b));
}

/** Kan deze week bij één van de gekozen winkels helemaal biologisch? */
function organicWeek(set: Recipe[], prefs: Prefs, prices: PriceData): boolean {
  return prefs.stores.some((storeId) => set.every((r) => allOrganic(r, storeId, prices)));
}

/**
 * Recepten die je voor één avond kunt inwisselen, de voordeligste eerst. Is de box
 * helemaal biologisch, dan blijft hij dat ook na het wisselen.
 */
export function alternatives(recipeIds: string[], index: number, prefs: Prefs, prices: PriceData): string[] {
  const current = recipeIds.map((id) => RECIPES.find((r) => r.id === id)).filter((r): r is Recipe => Boolean(r));
  if (!current[index]) return [];
  const strict = prefs.organic && organicWeek(current, prefs, prices);
  const options: { id: string; value: number }[] = [];
  for (const r of eligible(prefs, prices)) {
    if (recipeIds.includes(r.id)) continue;
    const trial = current.slice();
    trial[index] = r;
    if (strict && !organicWeek(trial, prefs, prices)) continue;
    options.push({ id: r.id, value: score(trial, prefs, prices) + PENALTY * varietyPenalty(trial, prefs, trial.length) });
  }
  return options.sort((a, b) => a.value - b.value).map((o) => o.id);
}
