/** Maat van een product, teruggebracht tot gram, milliliter en/of stuks. */
export interface Size {
  g?: number;
  ml?: number;
  st?: number;
  /** Aantal verpakkingen in een multipack, bijvoorbeeld 2 bij "2 x 125 g". */
  mult: number;
}

const AMOUNT = /(?:(\d+)\s*[x×*]\s*)?(\d+(?:[.,]\d+)?)\s*(kilogram|kilo|kg|gram|gr|g|milliliter|centiliter|deciliter|liter|ltr|lt|l|ml|cl|dl)\b/gi;
const PIECES = /(\d+)\s*(?:stuks|stuk|st)\b/i;
const PER_PIECE = /\bper\s+(?:stuk|bos|bosje|krop|struik|bol|plant)\b/i;
const PER_KILO = /\bper\s+(?:kilo|kg)\b/i;

const FACTOR: Record<string, ['g' | 'ml', number]> = {
  kilogram: ['g', 1000], kilo: ['g', 1000], kg: ['g', 1000],
  gram: ['g', 1], gr: ['g', 1], g: ['g', 1],
  liter: ['ml', 1000], ltr: ['ml', 1000], lt: ['ml', 1000], l: ['ml', 1000],
  ml: ['ml', 1], cl: ['ml', 10], dl: ['ml', 100],
  milliliter: ['ml', 1], centiliter: ['ml', 10], deciliter: ['ml', 100],
};

/** Leest een maat uit een maattekst ("ca. 390 g") of een productnaam ("Wortelen 750g"). */
export function parseSize(text: string): Size | null {
  if (!text) return null;
  const size: Size = { mult: 1 };
  let found = false;

  // De laatste hoeveelheid in de tekst telt: namen eindigen meestal op de maat.
  let last: RegExpExecArray | null = null;
  AMOUNT.lastIndex = 0;
  for (let m = AMOUNT.exec(text); m; m = AMOUNT.exec(text)) last = m;
  if (last) {
    const mult = last[1] ? parseInt(last[1], 10) : 1;
    const amount = parseFloat(last[2].replace(',', '.'));
    const [unit, factor] = FACTOR[last[3].toLowerCase()];
    if (amount > 0 && mult > 0) {
      size[unit] = Math.round(mult * amount * factor);
      size.mult = mult;
      found = true;
    }
  } else if (PER_KILO.test(text)) {
    size.g = 1000;
    found = true;
  }

  const pieces = PIECES.exec(text);
  if (pieces && parseInt(pieces[1], 10) > 0) {
    size.st = parseInt(pieces[1], 10);
    found = true;
  } else if (PER_PIECE.test(text)) {
    size.st = 1;
    found = true;
  }

  return found ? size : null;
}

/**
 * Combineert naam en maattekst. Bij sommige winkels (Jumbo) staat in de maattekst
 * het uitlekgewicht of niets; daar is de naam de betrouwbaarste bron.
 */
export function resolveSize(name: string, sizeText: string, nameFirst: boolean): Size | null {
  const fromName = parseSize(name);
  const fromText = parseSize(sizeText);
  const first = nameFirst ? fromName : fromText;
  const second = nameFirst ? fromText : fromName;
  if (!first) return second;
  if (!second) return first;
  const merged: Size = { ...first };
  if (merged.g === undefined && merged.ml === undefined) {
    if (second.g !== undefined) merged.g = second.g;
    if (second.ml !== undefined) merged.ml = second.ml;
    if (second.mult > 1) merged.mult = second.mult;
  }
  if (merged.st === undefined && second.st !== undefined) merged.st = second.st;
  return merged;
}
