import { plan } from './plan';
import type { PriceData } from './price';
import { ALL_DIETS, DEFAULT_STATE, encodeState, type BoxState } from './state';

/** De keuzes waarvan we de box vooraf uitrekenen. */
export const EXAMPLE_STATES = {
  /** Waar het formulier mee begint: vega, alles biologisch. */
  organic: DEFAULT_STATE,
  /** Dezelfde box met vlees en vis erbij. */
  mixed: { ...DEFAULT_STATE, diets: ALL_DIETS },
  /** Dezelfde box, niet biologisch. */
  plain: { ...DEFAULT_STATE, organic: false },
} satisfies Record<string, BoxState>;

/** De recepten van elke vooraf uitgerekende box. */
export type Example = Record<keyof typeof EXAMPLE_STATES, string[]>;

const KEYS = Object.keys(EXAMPLE_STATES) as (keyof typeof EXAMPLE_STATES)[];

/**
 * Rekent de boxen uit die bijna iedereen als eerste ziet. Dat gebeurt bij het bouwen van de site
 * (zie vite.config.ts), zodat de homepage er op een trage telefoon niet op hoeft te wachten.
 */
export function computeExample(prices: PriceData): Example {
  const example = {} as Example;
  for (const key of KEYS) example[key] = plan(EXAMPLE_STATES[key], prices).recipeIds;
  return example;
}

/**
 * De vooraf uitgerekende recepten voor precies deze keuzes, als we die hebben. Wat je uit de
 * voorraadkast toevoegt doet er niet toe: dat verandert de recepten niet.
 */
export function exampleFor(state: BoxState, example: Example): string[] | null {
  const wanted = encodeState({ ...state, recipes: [], store: null, extras: [] });
  const key = KEYS.find((k) => encodeState(EXAMPLE_STATES[k]) === wanted);
  return key ? example[key] : null;
}
