/** De supermarkten waarvan we prijzen kennen. */
export interface Store {
  id: string;
  name: string;
  /** Bezorgt in (bijna) heel Nederland en heeft een online mandje. */
  delivers: boolean;
  /** Bij deze winkel staat de maat betrouwbaarder in de naam dan in het maatveld. */
  nameFirst: boolean;
}

export const STORES: Store[] = [
  { id: 'ah', name: 'Albert Heijn', delivers: true, nameFirst: false },
  { id: 'jumbo', name: 'Jumbo', delivers: true, nameFirst: true },
  { id: 'plus', name: 'PLUS', delivers: true, nameFirst: false },
  { id: 'dirk', name: 'Dirk', delivers: false, nameFirst: false },
  { id: 'dekamarkt', name: 'DekaMarkt', delivers: false, nameFirst: false },
  { id: 'hoogvliet', name: 'Hoogvliet', delivers: false, nameFirst: false },
  { id: 'spar', name: 'SPAR', delivers: false, nameFirst: false },
];

export const STORE_BY_ID: Record<string, Store> = Object.fromEntries(STORES.map((s) => [s.id, s]));

/** Link die bij Albert Heijn in één keer alle producten in het mandje zet. */
export function ahBasketUrl(lines: { link: string; packs: number }[]): string | null {
  const parts: string[] = [];
  for (const line of lines) {
    const id = /^wi(\d+)/.exec(line.link)?.[1];
    if (id && line.packs > 0) parts.push(`p=${id}:${line.packs}`);
  }
  return parts.length ? `https://www.ah.nl/mijnlijst/add-multiple?${parts.join('&')}` : null;
}
