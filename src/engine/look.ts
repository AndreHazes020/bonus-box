import { INGREDIENT_BY_ID } from '../data/ingredients';
import type { Dish, Recipe } from '../data/recipes';

/**
 * Hoe een gerecht eruitziet op het bord. De site tekent bij elk recept een eigen bord,
 * en dit bestand bepaalt wat daarop ligt: de kleur van de saus, het graan, de groente
 * waar het meeste van in zit en wat er bovenop komt.
 */

export type Tone =
  | 'groen' | 'donkergroen' | 'lichtgroen' | 'rood' | 'oranje' | 'geel' | 'paars' | 'aubergine'
  | 'wit' | 'creme' | 'beige' | 'bruin' | 'roze';
/** De vorm van een stukje: een schijf wortel, een blok pompoen, een blad spinazie, een sperzieboon, een erwt, een roosje, een halve maan, een sliert. */
export type Form = 'schijf' | 'blok' | 'blad' | 'stok' | 'bol' | 'roos' | 'boog' | 'sliert';
export type Top = 'ei' | 'kaas' | 'zalm' | 'vis' | 'kip' | 'gehakt' | 'tofu' | 'bonen';
export type Grain = 'pasta' | 'rijst' | 'korrel';

export interface Bit {
  tone: Tone;
  form: Form;
}

export interface Look {
  dish: Dish;
  /** De natte ondergrond: saus, soep, puree of omelet. Null als het gerecht droog is. */
  sauce: Tone | null;
  /** Het graan dat je op het bord ziet liggen. */
  grain: Grain | null;
  /** De groente en peulvruchten die je het meest ziet, hoogstens drie. */
  bits: Bit[];
  /** Wat er bovenop ligt, het belangrijkste eerst. Hoogstens twee. */
  tops: Top[];
  /** Een lepel yoghurt erbij. */
  dollop: boolean;
  /** Geroosterde pitten erover. */
  seeds: boolean;
}

const BITS: Record<string, Bit> = {
  winterpeen: { tone: 'oranje', form: 'schijf' },
  paprika: { tone: 'rood', form: 'stok' },
  courgette: { tone: 'groen', form: 'boog' },
  prei: { tone: 'lichtgroen', form: 'schijf' },
  broccoli: { tone: 'groen', form: 'roos' },
  bloemkool: { tone: 'wit', form: 'roos' },
  spinazie: { tone: 'donkergroen', form: 'blad' },
  boerenkool: { tone: 'donkergroen', form: 'blad' },
  sperziebonen: { tone: 'groen', form: 'stok' },
  champignons: { tone: 'beige', form: 'boog' },
  tomaten: { tone: 'rood', form: 'schijf' },
  komkommer: { tone: 'lichtgroen', form: 'schijf' },
  aubergine: { tone: 'aubergine', form: 'boog' },
  pompoen: { tone: 'oranje', form: 'blok' },
  aardappelen: { tone: 'creme', form: 'blok' },
  bieten: { tone: 'paars', form: 'schijf' },
  kool: { tone: 'lichtgroen', form: 'stok' },
  zuurkool: { tone: 'geel', form: 'sliert' },
  doperwten: { tone: 'groen', form: 'bol' },
  mais: { tone: 'geel', form: 'bol' },
  kidneybonen: { tone: 'paars', form: 'bol' },
  kikkererwten: { tone: 'beige', form: 'bol' },
  'witte-bonen': { tone: 'creme', form: 'bol' },
  'bruine-bonen': { tone: 'bruin', form: 'bol' },
  linzen: { tone: 'bruin', form: 'bol' },
};

const TOPS: Record<string, Top> = {
  zalm: 'zalm', tonijn: 'vis', makreel: 'vis', witvis: 'vis',
  kipdijfilet: 'kip', kipdrumsticks: 'kip', rundergehakt: 'gehakt',
  eieren: 'ei', feta: 'kaas', mozzarella: 'kaas', tofu: 'tofu',
};
/** Wat er het eerst bovenop komt als er meer is. */
const TOP_ORDER: Top[] = ['zalm', 'vis', 'kip', 'gehakt', 'ei', 'tofu', 'bonen', 'kaas'];
/** Bonen, linzen en kikkererwten. In stamppot zie je ze alleen als je ze apart krokant bakt: dan liggen ze erbovenop. */
const PULSES = new Set(['witte-bonen', 'bruine-bonen', 'kidneybonen', 'kikkererwten', 'linzen']);

const GRAINS: Record<string, Grain> = { pasta: 'pasta', rijst: 'rijst', couscous: 'korrel', bulgur: 'korrel' };

/** Geeft smaak of gaat op in de saus: dat teken je niet los. */
const UNSEEN = new Set(['ui', 'knoflook', 'citroen', 'tomatenblokjes', 'kokosmelk', 'rode-linzen', 'yoghurt']);

/** Kennen we dit ingrediënt, dan weten we hoe het op het bord komt (of dat je het niet ziet). */
export function drawn(ingredientId: string): boolean {
  return ingredientId in BITS || ingredientId in TOPS || ingredientId in GRAINS || UNSEEN.has(ingredientId);
}

/** Hoeveel gram er van een ingrediënt in het recept zit, om te kiezen wat je het meest ziet. */
function grams(id: string, qty: number): number {
  const ing = INGREDIENT_BY_ID[id];
  return ing?.unit === 'st' ? qty * (ing.gPerSt ?? 100) : qty;
}

export function lookOf(recipe: Recipe): Look {
  const has = (id: string): boolean => recipe.ingredients.some(([ingId]) => ingId === id);
  const flavour = (id: string): boolean => recipe.pantry.some(([itemId]) => itemId === id);
  const byWeight = recipe.ingredients.slice().sort((a, b) => grams(b[0], b[1]) - grams(a[0], a[1]));

  // Een frittata en een hartige pannenkoek zijn zelf de ondergrond: de eieren zie je niet los.
  const omelet = recipe.dish === 'koekenpan' && (recipe.family === 'ei' || recipe.family === 'pannenkoek') && !has('tomatenblokjes');
  // In stamppot gaan de aardappels en de bieten op in de puree. Bonen roer je erdoor (dan zie je ze niet)
  // of je bakt ze krokant met paprikapoeder (dan liggen ze er oranje bovenop).
  const stamppot = recipe.dish === 'stamppot';
  const mashed = stamppot ? new Set(['aardappelen', 'bieten', ...PULSES]) : new Set<string>();

  let sauce: Tone | null = null;
  if (stamppot) sauce = has('bieten') ? 'roze' : 'creme';
  else if (omelet) sauce = 'geel';
  else if (has('tomatenblokjes')) sauce = has('kokosmelk') || flavour('kerrie') ? 'oranje' : 'rood';
  else if (has('kokosmelk')) sauce = 'geel';
  else if (flavour('pindakaas')) sauce = 'bruin';
  else if (recipe.dish === 'soep') sauce = BITS[byWeight.find(([id]) => BITS[id])?.[0] ?? '']?.tone ?? 'creme';

  const bits: Bit[] = [];
  for (const [id] of byWeight) {
    const bit = BITS[id];
    if (!bit || mashed.has(id) || bit.tone === sauce) continue;
    if (bits.some((other) => other.tone === bit.tone && other.form === bit.form)) continue;
    bits.push(bit);
    if (bits.length === 3) break;
  }

  const found = new Set(recipe.ingredients.flatMap(([id]) => (TOPS[id] && !(omelet && id === 'eieren') ? [TOPS[id]] : [])));
  if (stamppot && flavour('paprikapoeder') && recipe.ingredients.some(([id]) => PULSES.has(id))) found.add('bonen');
  const tops = TOP_ORDER.filter((top) => found.has(top)).slice(0, 2);

  const grainId = recipe.ingredients.find(([id]) => GRAINS[id])?.[0];
  let grain = grainId ? GRAINS[grainId] : null;
  // In soep zie je de pasta niet liggen. Bij wokgerechten staat de rijst ernaast, behalve in nasi.
  // Op de bakplaat ligt alleen de groente, maar pasta uit de oven zit wel in de schaal.
  if (recipe.dish === 'soep') grain = null;
  if (recipe.dish === 'wok' && recipe.family !== 'nasi') grain = null;
  if (recipe.dish === 'bakplaat' && grain !== 'pasta') grain = null;

  return { dish: recipe.dish, sauce, grain, bits, tops, dollop: has('yoghurt'), seeds: flavour('pitten') };
}
