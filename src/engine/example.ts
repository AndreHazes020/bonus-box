import { plan } from './plan';
import type { PriceData } from './price';
import { DEFAULT_STATE } from './state';

/** De box voor de standaardkeuzes, met en zonder biologisch. */
export interface Example {
  organic: string[];
  plain: string[];
}

/**
 * Rekent de voorbeeldbox van de homepage uit. Dat gebeurt bij het bouwen van de site
 * (zie vite.config.ts), zodat de homepage er op een trage telefoon niet op hoeft te wachten.
 */
export function computeExample(prices: PriceData): Example {
  return {
    organic: plan({ ...DEFAULT_STATE, organic: true }, prices).recipeIds,
    plain: plan({ ...DEFAULT_STATE, organic: false }, prices).recipeIds,
  };
}
