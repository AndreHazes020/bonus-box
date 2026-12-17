import { PRICES } from '../data/prices';
import { RECIPE_BY_ID } from '../data/recipes';
import { computeExample, type Example } from '../engine/example';

let cached: Example | null = null;

/** De box voor de standaardkeuzes: vooraf uitgerekend bij het bouwen van de site, anders hier. */
export function example(): Example {
  if (!cached) {
    const built = typeof __HOME_EXAMPLE__ !== 'undefined' ? __HOME_EXAMPLE__ : undefined;
    const usable = built && [...built.organic, ...built.plain].every((id) => RECIPE_BY_ID[id]);
    cached = usable ? built : computeExample(PRICES);
  }
  return cached;
}
