import type { PriceData } from '../engine/price';
import raw from './prices.json';

/** De laatste prijzen die de bron heeft, opgehaald door scripts/update-prices.ts. */
export const PRICES = raw as unknown as PriceData;
