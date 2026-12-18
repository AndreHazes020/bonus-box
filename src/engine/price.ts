import { INGREDIENT_BY_ID, PANTRY, PANTRY_BY_ID, type Ingredient, type Keeps, type PantryItem } from '../data/ingredients';
import { RECIPE_BY_ID, SERVES, type Recipe } from '../data/recipes';
import type { Candidate } from './match';

/** De inhoud van prices.json. */
export interface PriceData {
  date: string;
  source: string;
  stores: Record<string, { url: string; items: Record<string, Candidate[]> }>;
}

export interface Product {
  name: string;
  url: string;
  link: string;
  price: number;
  qty: number;
  bio: boolean;
}

/** Eén regel op de bon: een ingrediënt en het product dat we ervoor kopen. */
export interface Line {
  ing: Ingredient;
  /** Wat de recepten samen nodig hebben, in de eenheid van het ingrediënt. */
  need: number;
  /** Null als deze winkel het niet heeft; `cost` is dan een schatting. */
  product: Product | null;
  packs: number;
  cost: number;
  bought: number;
  leftover: number;
  recipes: string[];
}

/** Iets uit de voorraadkast dat de recepten van deze week vragen. */
export interface PantryNeed {
  item: PantryItem;
  /** Opgeteld over de recepten, in de maat van het product: theelepels, stuks of gram. */
  amount: number;
  recipes: string[];
}

/** Iets uit de voorraadkast, met de verpakking die je er bij deze winkel voor zou kopen. */
export interface PantryLine extends PantryNeed {
  /** Hoeveel gram of milliliter de week ervan gebruikt. */
  uses: number;
  /** Null als deze winkel het niet verkoopt. */
  product: Product | null;
  packs: number;
  cost: number;
  /** Voor hoeveel geld je deze week van die verpakking gebruikt. */
  worth: number;
}

export interface Basket {
  storeId: string;
  lines: Line[];
  /** Het bedrag van de box zelf, zonder de voorraadkast. */
  total: number;
  missing: number;
  bioLines: number;
  lineCount: number;
  /** Deel van het bedrag dat je ook echt opeet (0 tot 1). */
  used: number;
  /** Waarde van wat overblijft, zwaarder geteld als het snel bederft. */
  waste: number;
  /** Alles wat de week uit de voorraadkast vraagt. */
  pantry: PantryLine[];
  /** Wat je daarvan erbij koopt omdat je het niet in huis hebt. */
  extras: PantryLine[];
  extrasTotal: number;
  /** De box en wat je uit de voorraadkast erbij koopt, samen. */
  sum: number;
}

/** Tot 10% te weinig kopen we geen extra verpakking: 440 gram nodig, pak van 400 is prima. */
const TOLERANCE = 0.1;
const WASTE_WEIGHT: Record<Keeps, number> = { dagen: 1, week: 0.6, lang: 0.15 };

export function packsFor(need: number, qty: number): number {
  return Math.max(1, Math.ceil((need * (1 - TOLERANCE)) / qty - 1e-9));
}

/** Per ingrediënt: hoeveel de recepten samen nodig hebben, en welke recepten dat zijn. */
export type Needs = Map<string, { need: number; recipes: string[] }>;

/** Telt op wat een lijst recepten samen nodig heeft voor het gekozen aantal personen. */
export function needsOf(recipeIds: string[], persons: number): Needs {
  const needs: Needs = new Map();
  for (const id of recipeIds) {
    const recipe = RECIPE_BY_ID[id];
    if (!recipe) continue;
    for (const [ingId, qty] of recipe.ingredients) {
      const entry = needs.get(ingId) ?? { need: 0, recipes: [] };
      entry.need += (qty * persons) / SERVES;
      entry.recipes.push(id);
      needs.set(ingId, entry);
    }
  }
  return needs;
}

/** Telt op wat een lijst recepten samen uit de voorraadkast vraagt, in de volgorde van de voorraadkast. */
export function pantryOf(recipeIds: string[], persons: number): PantryNeed[] {
  const needs = new Map<string, PantryNeed>();
  for (const id of recipeIds) {
    const recipe = RECIPE_BY_ID[id];
    if (!recipe) continue;
    for (const [itemId, amount] of recipe.pantry) {
      const item = PANTRY_BY_ID[itemId];
      if (!item) continue;
      const entry = needs.get(itemId) ?? { item, amount: 0, recipes: [] };
      entry.amount += (amount * persons) / SERVES;
      entry.recipes.push(id);
      needs.set(itemId, entry);
    }
  }
  return PANTRY.flatMap((item) => needs.get(item.id) ?? []);
}

/** Kiest de verpakking waarmee je voor het minste geld genoeg in huis haalt. */
export function pickProduct(cands: Candidate[] | undefined, need: number, organic: boolean): { cand: Candidate; packs: number } | null {
  if (!cands?.length) return null;
  // Biologisch gekozen: alleen biologische verpakkingen, tenzij de winkel er geen heeft.
  let bioOnly = false;
  if (organic) {
    for (let i = 0; i < cands.length; i++) if (cands[i][4] === 1) bioOnly = true;
  }
  let best: Candidate | null = null;
  let bestPacks = 0;
  let bestCost = Infinity;
  let bestLeft = Infinity;
  for (let i = 0; i < cands.length; i++) {
    const cand = cands[i];
    if (bioOnly && cand[4] !== 1) continue;
    const packs = packsFor(need, cand[3]);
    const cost = packs * cand[2];
    const left = packs * cand[3] - need;
    if (cost < bestCost - 1e-9 || (Math.abs(cost - bestCost) < 1e-9 && left < bestLeft)) {
      best = cand;
      bestPacks = packs;
      bestCost = cost;
      bestLeft = left;
    }
  }
  return best ? { cand: best, packs: bestPacks } : null;
}

/** Wat een ingrediënt ongeveer kost als een winkel het niet heeft: de middelste prijs elders. */
function estimate(prices: PriceData, ingId: string, need: number, organic: boolean): number {
  const costs: number[] = [];
  for (const store of Object.values(prices.stores)) {
    const pick = pickProduct(store.items[ingId], need, organic);
    if (pick) costs.push(pick.packs * pick.cand[2]);
  }
  if (!costs.length) return 0;
  costs.sort((a, b) => a - b);
  return costs[Math.floor(costs.length / 2)];
}

/** De optelsom van een bon, zonder de regels. */
export interface Quote {
  total: number;
  missing: number;
  bioLines: number;
  lineCount: number;
  /** Deel van het bedrag dat je ook echt opeet (0 tot 1). */
  used: number;
  /** Waarde van wat overblijft, zwaarder geteld als het snel bederft. */
  waste: number;
}

/** Wat één regel van de bon optelt: het product dat we kiezen en wat dat kost. */
interface LineSum {
  /** Null als deze winkel het niet heeft; `cost` is dan een schatting. */
  pick: { cand: Candidate; packs: number } | null;
  cost: number;
  bought: number;
  leftover: number;
  bio: boolean;
  /** Het deel van het bedrag dat je opeet. */
  usedValue: number;
  /** Waarde van wat overblijft, zwaarder geteld als het snel bederft. */
  waste: number;
}

type Store = PriceData['stores'][string] | undefined;

/** Rekent één ingrediënt uit bij één winkel. */
function lineSum(store: Store, prices: PriceData, ing: Ingredient, need: number, organic: boolean): LineSum {
  const pick = pickProduct(store?.items[ing.id], need, organic);
  if (!pick) {
    const cost = estimate(prices, ing.id, need, organic);
    return { pick: null, cost, bought: need, leftover: 0, bio: false, usedValue: cost, waste: 0 };
  }
  const cost = pick.packs * pick.cand[2];
  const bought = pick.packs * pick.cand[3];
  const leftover = Math.max(0, bought - need);
  const leftValue = (leftover / bought) * cost;
  return { pick, cost, bought, leftover, bio: pick.cand[4] === 1, usedValue: cost - leftValue, waste: leftValue * WASTE_WEIGHT[ing.keeps] };
}

/**
 * Rekent uit wat een lijst ingrediënten bij één winkel kost. Met `lines` erbij
 * krijg je ook de bonregels terug.
 */
export function quote(storeId: string, needs: Needs, organic: boolean, prices: PriceData, lines?: Line[]): Quote {
  const store = prices.stores[storeId];
  let total = 0;
  let missing = 0;
  let bioLines = 0;
  let lineCount = 0;
  let usedValue = 0;
  let waste = 0;

  for (const [ingId, { need, recipes }] of needs) {
    const ing = INGREDIENT_BY_ID[ingId];
    if (!ing) continue;
    const line = lineSum(store, prices, ing, need, organic);
    lineCount += 1;
    total += line.cost;
    usedValue += line.usedValue;
    waste += line.waste;
    if (!line.pick) missing += 1;
    else if (line.bio) bioLines += 1;
    if (!lines) continue;
    const cand = line.pick?.cand;
    lines.push({
      ing, need, recipes, packs: line.pick?.packs ?? 0, cost: line.cost, bought: line.bought, leftover: line.leftover,
      product: cand && store ? { name: cand[0], link: cand[1], url: store.url + cand[1], price: cand[2], qty: cand[3], bio: line.bio } : null,
    });
  }

  return { total, missing, bioLines, lineCount, waste, used: total > 0 ? usedValue / total : 1 };
}

/**
 * Een snelle rekenaar voor de planner. Die bekijkt duizenden weken bij dezelfde winkel, en
 * daarin komt dezelfde hoeveelheid van een ingrediënt telkens terug. Deze rekenaar onthoudt
 * wat zo'n hoeveelheid kost en geeft dezelfde optelsom als `quote`, zonder de bonregels.
 */
export function quoter(storeId: string, persons: number, organic: boolean, prices: PriceData): (recipes: readonly Recipe[]) => Quote {
  const store = prices.stores[storeId];
  const slotOf = new Map<string, number>();
  const ings: Ingredient[] = [];
  const known: Map<number, LineSum>[] = [];
  const needs: number[] = [];
  const parts = new Map<Recipe, { slots: number[]; amounts: number[] }>();

  /** Zet de ingrediënten van een recept één keer om naar vakjes in `needs`. */
  const partsOf = (recipe: Recipe): { slots: number[]; amounts: number[] } => {
    let found = parts.get(recipe);
    if (found) return found;
    found = { slots: [], amounts: [] };
    for (const [ingId, qty] of recipe.ingredients) {
      const ing = INGREDIENT_BY_ID[ingId];
      if (!ing) continue;
      let slot = slotOf.get(ingId);
      if (slot === undefined) {
        slot = ings.length;
        slotOf.set(ingId, slot);
        ings.push(ing);
        known.push(new Map());
        needs.push(0);
      }
      found.slots.push(slot);
      found.amounts.push((qty * persons) / SERVES);
    }
    parts.set(recipe, found);
    return found;
  };

  return (recipes) => {
    for (const recipe of recipes) partsOf(recipe);
    needs.fill(0);
    for (const recipe of recipes) {
      const { slots, amounts } = partsOf(recipe);
      for (let i = 0; i < slots.length; i++) needs[slots[i]] += amounts[i];
    }
    let total = 0;
    let missing = 0;
    let bioLines = 0;
    let lineCount = 0;
    let usedValue = 0;
    let waste = 0;
    for (let slot = 0; slot < needs.length; slot++) {
      const need = needs[slot];
      if (need <= 0) continue;
      let line = known[slot].get(need);
      if (!line) {
        line = lineSum(store, prices, ings[slot], need, organic);
        known[slot].set(need, line);
      }
      lineCount += 1;
      total += line.cost;
      usedValue += line.usedValue;
      waste += line.waste;
      if (!line.pick) missing += 1;
      else if (line.bio) bioLines += 1;
    }
    return { total, missing, bioLines, lineCount, waste, used: total > 0 ? usedValue / total : 1 };
  };
}

/**
 * Wat de week uit de voorraadkast vraagt, met per ding de verpakking die je er bij deze winkel
 * voor zou kopen. Kies je biologisch, dan is dat de biologische als de winkel die heeft.
 */
export function pantryLines(storeId: string, recipeIds: string[], persons: number, organic: boolean, prices: PriceData): PantryLine[] {
  const store = prices.stores[storeId];
  return pantryOf(recipeIds, persons).map((need) => {
    // Zout en peper gaan op smaak: daar is één verpakking altijd genoeg voor.
    const uses = need.item.measure === 'smaak' ? 1 : need.amount * need.item.per;
    const pick = pickProduct(store?.items[need.item.id], uses, organic);
    if (!pick) return { ...need, uses, product: null, packs: 0, cost: 0, worth: 0 };
    const [name, link, price, qty, bio] = pick.cand;
    const cost = pick.packs * price;
    const worth = cost * Math.min(1, uses / (pick.packs * qty));
    return { ...need, uses, packs: pick.packs, cost, worth, product: { name, link, url: store.url + link, price, qty, bio: bio === 1 } };
  });
}

/**
 * De hele bon van de recepten bij één winkel. `extras` is wat je uit de voorraadkast erbij
 * koopt. Dat staat apart op de bon: het telt niet mee in wat biologisch is of wat je weggooit.
 */
export function basketFor(
  storeId: string, recipeIds: string[], persons: number, organic: boolean, prices: PriceData,
  needs: Needs = needsOf(recipeIds, persons), extras: readonly string[] = [],
): Basket {
  const lines: Line[] = [];
  const bill = quote(storeId, needs, organic, prices, lines);
  const pantry = pantryLines(storeId, recipeIds, persons, organic, prices);
  const added = pantry.filter((line) => line.product && extras.includes(line.item.id));
  const extrasTotal = added.reduce((total, line) => total + line.cost, 0);
  return { storeId, lines, ...bill, pantry, extras: added, extrasTotal, sum: bill.total + extrasTotal };
}

/** Regels op de bon die niet biologisch zijn. Wat de winkel niet verkoopt, is ook niet biologisch. */
export function notOrganic(bill: { bioLines: number; lineCount: number }): number {
  return bill.lineCount - bill.bioLines;
}

type Ranked = Pick<Quote, 'total' | 'missing' | 'bioLines' | 'lineCount'>;

/**
 * De volgorde waarin we winkels aanraden. Kies je biologisch, dan gaat de winkel
 * voor waar het meeste biologisch te koop is: een goedkopere winkel waar een deel
 * gangbaar is, is niet wat je vroeg. Daarna telt wie alles verkoopt, en dan de prijs.
 */
function rank(organic: boolean): (a: Ranked, b: Ranked) => number {
  return (a, b) => (organic ? notOrganic(a) - notOrganic(b) : 0) || a.missing - b.missing || a.total - b.total;
}

/** Kiest uit de bonnen de winkel die we aanraden. */
export function recommend<T extends Ranked>(bills: readonly T[], organic: boolean): T | null {
  const before = rank(organic);
  let best: T | null = null;
  for (const bill of bills) if (!best || before(bill, best) < 0) best = bill;
  return best;
}

export interface Comparison {
  /** Alle winkels, de winkel die we aanraden eerst. */
  baskets: Basket[];
  /** De winkel die we aanraden. */
  best: Basket | null;
  /** De winkel met het laagste bedrag. Dat is een andere dan `best` als daar minder biologisch is of iets ontbreekt. */
  cheapest: Basket | null;
}

/**
 * Zet de bonnen van de winkels naast elkaar en zegt welke we aanraden. Wat je uit de
 * voorraadkast erbij koopt (`extras`) telt mee in het bedrag waarop we vergelijken.
 */
export function compare(
  recipeIds: string[], persons: number, organic: boolean, storeIds: string[], prices: PriceData,
  extras: readonly string[] = [],
): Comparison {
  const needs = needsOf(recipeIds, persons);
  const before = rank(organic);
  const priced = (basket: Basket): Ranked => ({ total: basket.sum, missing: basket.missing, bioLines: basket.bioLines, lineCount: basket.lineCount });
  const baskets = storeIds
    .filter((id) => prices.stores[id])
    .map((id) => basketFor(id, recipeIds, persons, organic, prices, needs, extras))
    .sort((a, b) => before(priced(a), priced(b)));
  const best = recipeIds.length ? baskets[0] ?? null : null;
  // Bij een gelijk bedrag blijft de aangeraden winkel de goedkoopste.
  let cheapest = best;
  for (const basket of baskets) if (cheapest && basket.sum < cheapest.sum - 1e-9) cheapest = basket;
  return { baskets, best, cheapest };
}
