import { INGREDIENT_BY_ID, type Ingredient, type Keeps } from '../data/ingredients';
import { RECIPE_BY_ID, SERVES } from '../data/recipes';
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

export interface Basket {
  storeId: string;
  lines: Line[];
  total: number;
  missing: number;
  bioLines: number;
  lineCount: number;
  /** Deel van het bedrag dat je ook echt opeet (0 tot 1). */
  used: number;
  /** Waarde van wat overblijft, zwaarder geteld als het snel bederft. */
  waste: number;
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

/**
 * Rekent uit wat een lijst ingrediënten bij één winkel kost. Met `lines` erbij
 * krijg je ook de bonregels terug; de planner laat die weg, want hij rekent
 * duizenden weken door en heeft alleen de optelsom nodig.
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
    lineCount += 1;
    const pick = pickProduct(store?.items[ingId], need, organic);
    if (!pick) {
      const cost = estimate(prices, ingId, need, organic);
      lines?.push({ ing, need, product: null, packs: 0, cost, bought: need, leftover: 0, recipes });
      total += cost;
      usedValue += cost;
      missing += 1;
      continue;
    }
    const price = pick.cand[2];
    const qty = pick.cand[3];
    const bio = pick.cand[4];
    const cost = pick.packs * price;
    const bought = pick.packs * qty;
    const leftover = Math.max(0, bought - need);
    lines?.push({
      ing, need, packs: pick.packs, cost, bought, leftover, recipes,
      product: { name: pick.cand[0], link: pick.cand[1], url: store.url + pick.cand[1], price, qty, bio: bio === 1 },
    });
    total += cost;
    if (bio === 1) bioLines += 1;
    const leftValue = (leftover / bought) * cost;
    usedValue += cost - leftValue;
    waste += leftValue * WASTE_WEIGHT[ing.keeps];
  }

  return { total, missing, bioLines, lineCount, waste, used: total > 0 ? usedValue / total : 1 };
}

/** De hele bon van de recepten bij één winkel. */
export function basketFor(
  storeId: string, recipeIds: string[], persons: number, organic: boolean, prices: PriceData,
  needs: Needs = needsOf(recipeIds, persons),
): Basket {
  const lines: Line[] = [];
  return { storeId, lines, ...quote(storeId, needs, organic, prices, lines) };
}

/** Aandeel biologische regels op de bon. */
export function bioShare(bill: { bioLines: number; lineCount: number }): number {
  return bill.lineCount ? bill.bioLines / bill.lineCount : 0;
}

/** Zoveel minder biologisch dan de beste winkel mag een winkel hebben om nog mee te doen. */
const BIO_MARGIN = 0.15;

/**
 * Kiest uit de bonnen de winkel die we aanraden: de goedkoopste. Wie alles heeft gaat
 * voor. Kies je biologisch, dan doen alleen winkels mee die bijna net zo veel biologisch
 * kunnen leveren als de beste: anders wint de winkel die het minst biologisch verkoopt.
 *
 * De planner gebruikt dezelfde regel, zodat hij de week samenstelt voor de winkel die
 * je daarna ook echt te zien krijgt.
 */
export function recommend<T extends Pick<Quote, 'total' | 'missing' | 'bioLines' | 'lineCount'>>(bills: readonly T[], organic: boolean): T | null {
  let fewestMissing = Infinity;
  for (const bill of bills) if (bill.missing < fewestMissing) fewestMissing = bill.missing;
  let top = 0;
  if (organic) {
    for (const bill of bills) if (bill.missing === fewestMissing) top = Math.max(top, bioShare(bill));
  }
  let best: T | null = null;
  for (const bill of bills) {
    if (bill.missing !== fewestMissing) continue;
    if (organic && bioShare(bill) < top - BIO_MARGIN) continue;
    if (!best || bill.total < best.total) best = bill;
  }
  return best;
}

export interface Comparison {
  /** Alle winkels, goedkoopste eerst. */
  baskets: Basket[];
  /** De winkel die we aanraden. */
  best: Basket | null;
}

/** Zet de bonnen van de winkels naast elkaar en zegt welke we aanraden. */
export function compare(recipeIds: string[], persons: number, organic: boolean, storeIds: string[], prices: PriceData): Comparison {
  const needs = needsOf(recipeIds, persons);
  const baskets = storeIds
    .filter((id) => prices.stores[id])
    .map((id) => basketFor(id, recipeIds, persons, organic, prices, needs))
    .sort((a, b) => a.total - b.total);
  return { baskets, best: recipeIds.length ? recommend(baskets, organic) : null };
}
