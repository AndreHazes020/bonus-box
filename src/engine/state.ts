import { PANTRY } from '../data/ingredients';
import { RECIPE_BY_ID, type Diet } from '../data/recipes';
import { STORES, STORE_BY_ID } from '../data/stores';
import type { Prefs } from './plan';

export type Mode = 'bezorgen' | 'halen';

/** Alles wat een box bepaalt. Staat in de link, zodat je een box kunt bewaren en delen. */
export interface BoxState extends Prefs {
  mode: Mode;
  /** Gekozen recepten. Leeg betekent: laat de planner kiezen. */
  recipes: string[];
  /** Winkel die de gebruiker zelf koos. Null betekent: de goedkoopste. */
  store: string | null;
  /** Wat je uit de voorraadkast erbij koopt, omdat je het niet in huis hebt. */
  extras: string[];
}

export const DELIVERY_STORES = STORES.filter((s) => s.delivers).map((s) => s.id);
export const ALL_STORES = STORES.map((s) => s.id);
export const MINUTE_OPTIONS = [20, 30, 45];
export const PAN_OPTIONS = [1, 2, 3];
export const MAX_PERSONS = 8;
export const MAX_DINNERS = 7;

export const ALL_DIETS: Diet[] = ['vega', 'vis', 'vlees'];

export const DEFAULT_STATE: BoxState = {
  persons: 2,
  dinners: 5,
  // Vega is biologisch het goedkoopst. Vlees en vis kies je er zelf bij.
  diets: ['vega'],
  // Ruim, zodat de planner uit alle recepten kan kiezen. Wie weinig tijd of geen oven heeft, zet het strakker.
  maxMinutes: 45,
  maxPans: 3,
  oven: true,
  organic: true,
  mode: 'bezorgen',
  stores: DELIVERY_STORES,
  recipes: [],
  store: null,
  extras: [],
};

const clamp = (value: number, min: number, max: number, fallback: number): number =>
  Number.isFinite(value) ? Math.min(max, Math.max(min, Math.round(value))) : fallback;

export function encodeState(state: BoxState): string {
  const params = new URLSearchParams();
  params.set('p', String(state.persons));
  params.set('n', String(state.dinners));
  params.set('d', state.diets.join('.'));
  params.set('t', String(state.maxMinutes));
  params.set('k', String(state.maxPans));
  if (!state.oven) params.set('o', '0');
  params.set('bio', state.organic ? '1' : '0');
  params.set('m', state.mode === 'halen' ? 'h' : 'b');
  params.set('s', state.stores.join('.'));
  if (state.recipes.length) params.set('r', state.recipes.join('.'));
  if (state.store) params.set('w', state.store);
  if (state.extras.length) params.set('x', state.extras.join('.'));
  return params.toString();
}

/** Leest een box uit een link. Alles wat niet klopt valt terug op de standaardkeuze. */
export function decodeState(query: string): BoxState {
  const params = new URLSearchParams(query);
  const list = (key: string): string[] => (params.get(key) ?? '').split('.').filter(Boolean);
  const d = DEFAULT_STATE;

  const mode: Mode = params.get('m') === 'h' ? 'halen' : 'bezorgen';
  const allowedStores = mode === 'bezorgen' ? DELIVERY_STORES : ALL_STORES;
  const stores = [...new Set(list('s'))].filter((id) => allowedStores.includes(id));
  const diets = ALL_DIETS.filter((diet) => list('d').includes(diet));
  const minutes = Number(params.get('t'));
  const pans = Number(params.get('k'));
  const extras = list('x');
  const recipes = [...new Set(list('r'))].filter((id) => RECIPE_BY_ID[id]).slice(0, MAX_DINNERS);
  const store = params.get('w');

  return {
    persons: clamp(Number(params.get('p') ?? NaN), 1, MAX_PERSONS, d.persons),
    dinners: clamp(Number(params.get('n') ?? NaN), 1, MAX_DINNERS, d.dinners),
    diets: diets.length ? diets : d.diets,
    maxMinutes: MINUTE_OPTIONS.includes(minutes) ? minutes : d.maxMinutes,
    maxPans: PAN_OPTIONS.includes(pans) ? pans : d.maxPans,
    oven: params.get('o') !== '0',
    organic: params.get('bio') !== '0',
    mode,
    stores: stores.length ? stores : allowedStores,
    recipes,
    store: store && STORE_BY_ID[store] && (stores.length ? stores : allowedStores).includes(store) ? store : null,
    extras: PANTRY.map((item) => item.id).filter((id) => extras.includes(id)),
  };
}
