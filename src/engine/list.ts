import type { Aisle } from '../data/ingredients';
import { amountLabel, euro } from './format';
import type { Basket } from './price';

/** De afdelingen van de boodschappenlijst, in de volgorde waarin je door de winkel loopt. */
export const AISLES: { id: Aisle; label: string }[] = [
  { id: 'groente', label: 'Groente en fruit' },
  { id: 'zuivel', label: 'Zuivel, eieren en tofu' },
  { id: 'vlees-vis', label: 'Vlees en vis' },
  { id: 'houdbaar', label: 'Houdbaar' },
  { id: 'diepvries', label: 'Diepvries' },
];

/** Wat je uit de voorraadkast erbij koopt staat onderaan de lijst, in een eigen groep. */
export const PANTRY_LABEL = 'Voorraadkast';

/** Een lijst met de producten van de winkel, of een lijst zonder merken die in elke winkel werkt. */
export type ListKind = 'winkel' | 'los';

/** Wat je bij de winkel in je mandje legt: de box en wat je uit de voorraadkast erbij koopt. */
export function basketProducts(basket: Basket): { link: string; packs: number }[] {
  return [...basket.lines, ...basket.extras].flatMap((line) => (line.product ? [{ link: line.product.link, packs: line.packs }] : []));
}

/** De lijst als platte tekst, om te kopiëren of te delen. `day` is de dag van de prijzen, zoals "12 december". */
export function listText(basket: Basket, kind: ListKind, storeName: string, day: string): string {
  const out = [kind === 'winkel' ? `Boodschappenlijst ${storeName}, prijzen van ${day}` : 'Boodschappenlijst'];
  for (const aisle of AISLES) {
    const lines = basket.lines.filter((line) => line.ing.aisle === aisle.id);
    if (!lines.length) continue;
    out.push('', aisle.label);
    for (const line of lines) {
      out.push(kind === 'winkel' && line.product
        ? `- ${line.packs}x ${line.product.name} (voor ${amountLabel(line.ing, line.need)})`
        : `- ${amountLabel(line.ing, line.need)}`);
    }
  }
  if (basket.extras.length) {
    out.push('', PANTRY_LABEL);
    for (const line of basket.extras) {
      out.push(kind === 'winkel' && line.product ? `- ${line.packs}x ${line.product.name}` : `- ${line.item.name}`);
    }
  }
  if (kind === 'winkel') out.push('', `Samen ongeveer ${euro(basket.sum)}`);
  // In de tekst die je plakt horen gewone spaties.
  return out.join('\n').replace(/\u00a0/g, ' ');
}
