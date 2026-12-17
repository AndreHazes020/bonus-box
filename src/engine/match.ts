import type { Ingredient } from '../data/ingredients';
import { parseSize, resolveSize, type Size } from './size';
import { core, isBio, norm } from './text';

/** Een product zoals een prijsbron het aanlevert. */
export interface RawProduct {
  name: string;
  link: string;
  price: number;
  size: string;
}

/** [naam, link, prijs, inhoud in de eenheid van het ingrediënt, biologisch] */
export type Candidate = [name: string, link: string, price: number, qty: number, bio: 0 | 1];

// Kant-en-klaar, sauzen, snacks en dierenvoer zijn nooit het losse ingrediënt dat we zoeken.
const JUNK = /\b(chips|\w*saus|\w*soep|sap|smoothie|baby\w*|maaltijd\w*|salade|stamppot|schotel|pizza|quiche|taart|koek|snoep|drink\w*|thee|ijs|hond\w*|kat|katten\w*|olvarit|bonbebe|hipp|gerber|nutrilon|maanden|mnd|kruidenmix|spread|hummus|pesto|dressing|burgers?|schnitzel|nuggets|loempia|wraps?|sandwich|broodje|tosti|wokgroente|roerbak\w*|verspakket|pakket|proteine|protein)\b/;

/** Past dit (genormaliseerde) product bij het ingrediënt? */
export function matches(ing: Ingredient, normName: string): boolean {
  const rule = ing.match;
  if (rule.junk !== false && JUNK.test(normName)) return false;
  if (rule.core && !rule.core.test(core(normName))) return false;
  if (rule.any && !rule.any.test(normName)) return false;
  if (rule.all && !rule.all.test(normName)) return false;
  if (rule.not && rule.not.test(normName)) return false;
  return true;
}

const within = (range: [number, number] | undefined, value: number): boolean =>
  range !== undefined && value >= range[0] && value <= range[1];

/** Inhoud van een verpakking in de eenheid van het ingrediënt, of null als die niet past. */
export function quantityFor(ing: Ingredient, size: Size | null): number | null {
  if (!size) return null;
  const rule = ing.match;
  const mult = size.mult || 1;
  let qty: number | undefined;
  let perUnit: number | undefined;

  if (ing.unit === 'st') {
    if (rule.can) {
      const weight = size.g ?? size.ml;
      if (weight === undefined) return null;
      const each = weight / mult;
      const cans = within(rule.can, each) ? 1 : within(rule.canHalf, each) ? 0.5 : within(rule.canDouble, each) ? 2 : 0;
      return cans ? cans * mult : null;
    }
    qty = size.st ?? (ing.piece && size.g !== undefined ? Math.max(1, Math.round(size.g / ing.piece.g)) : undefined);
    perUnit = qty;
  } else if (ing.unit === 'g') {
    qty = size.g ?? (size.st !== undefined && ing.piece ? size.st * ing.piece.g : size.ml);
    perUnit = qty === undefined ? undefined : qty / mult;
  } else {
    qty = size.ml ?? size.g;
    perUnit = qty === undefined ? undefined : qty / mult;
  }

  if (qty === undefined || perUnit === undefined || qty <= 0) return null;
  if (rule.size && (perUnit < rule.size[0] || perUnit > rule.size[1])) return null;
  if (rule.skip?.includes(Math.round(perUnit))) return null;
  return qty;
}

/** De maat van een product, met vangnetten voor losse groente zonder (betrouwbare) maat. */
function sizeOf(ing: Ingredient, p: RawProduct, nameFirst: boolean): Size | null {
  const perPiece = Boolean(ing.match.core) && (ing.piece !== undefined || ing.unit === 'st');
  if (perPiece && nameFirst) {
    // "Prei 1 Stuk" met maattekst "100 g": het aantal stuks klopt, het gewicht is een gok van de bron.
    const fromName = parseSize(p.name);
    if (fromName?.st !== undefined && fromName.g === undefined) return { st: fromName.st, mult: 1 };
  }
  const size = resolveSize(p.name, p.size, nameFirst);
  // Geen maat bij los verkochte groente betekent: per stuk.
  return size ?? (perPiece ? { st: 1, mult: 1 } : null);
}

/** Alle producten van één winkel die bij een ingrediënt passen. */
export function findCandidates(ing: Ingredient, products: RawProduct[], nameFirst: boolean): Candidate[] {
  const out: Candidate[] = [];
  for (const p of products) {
    if (!(p.price > 0)) continue;
    const n = norm(p.name);
    if (!matches(ing, n)) continue;
    const qty = quantityFor(ing, sizeOf(ing, p, nameFirst));
    if (qty === null) continue;
    const perUnit = (p.price / qty) * (ing.unit === 'st' ? 1 : 1000);
    if (perUnit < ing.match.ppu[0] || perUnit > ing.match.ppu[1]) continue;
    out.push([p.name, p.link, p.price, qty, isBio(n) ? 1 : 0]);
  }
  return out;
}

/**
 * Houdt per soort (biologisch en gangbaar) de verpakkingen over die ertoe doen:
 * de goedkoopste per kilo, en kleinere verpakkingen die per stuk minder kosten.
 */
export function shortlist(ing: Ingredient, cands: Candidate[], max = 3): Candidate[] {
  // Een voorkeur (bijvoorbeeld volkoren) geldt voor de hele winkel, biologisch of niet.
  const prefer = ing.match.prefer;
  if (prefer) {
    const preferred = cands.filter((c) => prefer.test(norm(c[0])));
    if (preferred.length) cands = preferred;
  }
  const pick = (bio: 0 | 1): Candidate[] => {
    const list = cands.filter((c) => c[4] === bio);
    list.sort((a, b) => a[2] / a[3] - b[2] / b[3] || a[2] - b[2]);
    const frontier: Candidate[] = [];
    for (const c of list) {
      if (!frontier.length || c[2] < frontier[frontier.length - 1][2]) frontier.push(c);
    }
    if (frontier.length <= max) return frontier;
    const keep: Candidate[] = [];
    const step = (frontier.length - 1) / (max - 1);
    for (let i = 0; i < max; i++) keep.push(frontier[Math.round(i * step)]);
    return keep;
  };
  return [...pick(1), ...pick(0)];
}
