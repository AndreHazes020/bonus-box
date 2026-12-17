import { describe, expect, it } from 'vitest';
import { INGREDIENTS } from '../src/data/ingredients';
import { RECIPE_BY_ID, type Recipe } from '../src/data/recipes';
import type { Candidate } from '../src/engine/match';
import { alternatives, eligible, plan, repeats, score, varietyPenalty, type Prefs } from '../src/engine/plan';
import { compare, type PriceData } from '../src/engine/price';
import { ALL_STORES, DEFAULT_STATE, decodeState, encodeState } from '../src/engine/state';
import frozen from './fixtures/prices.json';

// Een vaste prijslijst, zodat deze tests niet omvallen als morgen de prijzen veranderen.
// Wat er elke dag binnenkomt wordt bewaakt in prices.test.ts.
const PRICES = frozen as unknown as PriceData;

const prefs = (over: Partial<Prefs> = {}): Prefs => ({ ...DEFAULT_STATE, ...over });
const recipes = (ids: string[]) => ids.map((id) => RECIPE_BY_ID[id]);

describe('de box samenstellen', () => {
  it('vult elk gevraagd aantal avonden, zonder dubbele recepten', () => {
    for (let dinners = 1; dinners <= 7; dinners++) {
      const result = plan(prefs({ dinners }), PRICES);
      expect(result.recipeIds.length).toBe(dinners);
      expect(new Set(result.recipeIds).size).toBe(dinners);
      expect(result.short).toBe(0);
    }
  });

  it('houdt zich aan soort eten, kooktijd en aantal pannen', () => {
    const wishes = prefs({ diets: ['vega'], maxMinutes: 20, maxPans: 1, dinners: 3 });
    for (const r of recipes(plan(wishes, PRICES).recipeIds)) {
      expect(r.diet).toBe('vega');
      expect(r.minutes).toBeLessThanOrEqual(20);
      expect(r.pans).toBeLessThanOrEqual(1);
    }
  });

  it('zegt eerlijk hoeveel avonden niet te vullen zijn als de wensen te streng zijn', () => {
    const wishes = prefs({ diets: ['vlees'], maxMinutes: 20, maxPans: 1, dinners: 5 });
    const result = plan(wishes, PRICES);
    expect(result.recipeIds.length).toBe(eligible(wishes).length);
    expect(result.short).toBe(5 - eligible(wishes).length);
  });

  it('geeft bij dezelfde wensen dezelfde box', () => {
    expect(plan(prefs(), PRICES)).toEqual(plan(prefs(), PRICES));
  });

  it('geeft bij "ander menu" een week zonder de recepten die je al zag', () => {
    const first = plan(prefs(), PRICES).recipeIds;
    const second = plan(prefs(), PRICES, new Set(first)).recipeIds;
    expect(second.length).toBe(first.length);
    expect(second.filter((id) => first.includes(id))).toEqual([]);
    const third = plan(prefs(), PRICES, new Set([...first, ...second])).recipeIds;
    expect(third.filter((id) => first.includes(id) || second.includes(id))).toEqual([]);
  });

  it('gebruikt een recept dat je al zag alleen opnieuw als er niets anders past', () => {
    const wishes = prefs({ diets: ['vis'], maxMinutes: 20, dinners: 2 });
    const pool = eligible(wishes).map((r) => r.id);
    const first = plan(wishes, PRICES).recipeIds;
    const second = plan(wishes, PRICES, new Set(first)).recipeIds;
    expect(second.length).toBe(2);
    const fresh = pool.filter((id) => !first.includes(id)).length;
    expect(second.filter((id) => !first.includes(id)).length).toBe(Math.min(2, fresh));
  });

  it('blijft niet hangen in een week die met een andere start goedkoper kan', () => {
    // Zoekt zelf veel grondiger (60 willekeurige starts) en eist dat de planner daar dicht bij zit.
    const cases: Partial<Prefs>[] = [{}, { persons: 1, dinners: 3 }, { persons: 4, dinners: 7, stores: ALL_STORES }, { organic: false, dinners: 4 }];
    for (const wishes of cases.map(prefs)) {
      const pool = eligible(wishes);
      const worth = (set: Recipe[]): number => score(set, wishes, PRICES) + 100 * varietyPenalty(set, wishes, wishes.dinners);
      let state = 7;
      const roll = (): number => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
      let deep = Infinity;
      for (let start = 0; start < 60; start++) {
        const rest = pool.slice();
        const chosen: Recipe[] = [];
        while (chosen.length < wishes.dinners) chosen.push(rest.splice(Math.floor(roll() * rest.length), 1)[0]);
        let current = worth(chosen);
        for (let improved = true; improved;) {
          improved = false;
          for (let i = 0; i < chosen.length; i++) {
            for (const r of pool) {
              if (chosen.includes(r)) continue;
              const trial = chosen.slice();
              trial[i] = r;
              const v = worth(trial);
              if (v < current - 1e-6) {
                chosen[i] = r;
                current = v;
                improved = true;
              }
            }
          }
        }
        deep = Math.min(deep, current);
      }
      expect(worth(recipes(plan(wishes, PRICES).recipeIds))).toBeLessThanOrEqual(deep * 1.06);
    }
  });

  it('zet van elk gekozen soort eten iets in de week, met hooguit twee keer vlees en vis op vijf avonden', () => {
    const set = recipes(plan(prefs({ dinners: 5 }), PRICES).recipeIds);
    const n = (diet: string) => set.filter((r) => r.diet === diet).length;
    expect(n('vega')).toBeGreaterThanOrEqual(1);
    expect(n('vis')).toBeGreaterThanOrEqual(1);
    expect(n('vlees')).toBeGreaterThanOrEqual(1);
    expect(n('vis')).toBeLessThanOrEqual(2);
    expect(n('vlees')).toBeLessThanOrEqual(2);
  });

  it('maakt een afwisselende week: niet twee keer dezelfde soort schotel, niet drie keer dezelfde groente', () => {
    for (const dinners of [3, 5, 7]) {
      for (const stores of [DEFAULT_STATE.stores, ALL_STORES]) {
        const wishes = prefs({ dinners, stores, persons: 4 });
        const set = recipes(plan(wishes, PRICES).recipeIds);
        expect(varietyPenalty(set, wishes, dinners)).toBe(0);
        expect(repeats(set)).toBeLessThanOrEqual(1);
      }
    }
  });

  it('kiest recepten die elkaars pakken opmaken: een losse gehaktschotel voor twee komt er niet alleen in', () => {
    const set = recipes(plan(prefs({ diets: ['vlees', 'vega'], dinners: 5 }), PRICES).recipeIds);
    const withMince = set.filter((r) => r.ingredients.some(([id]) => id === 'rundergehakt')).length;
    expect(withMince === 0 || withMince === 2).toBe(true);
  });

  it('stelt de week samen voor de winkel die we aanraden, niet voor een goedkopere winkel die niets biologisch heeft', () => {
    // "kaal" verkoopt niets biologisch en geeft eieren en feta bijna weg. "puur" heeft alles biologisch, maar eieren en feta zijn er onbetaalbaar.
    const traps = ['eieren', 'feta'];
    const shelf = (bio: 0 | 1, price: number, trapPrice: number): Record<string, Candidate[]> =>
      Object.fromEntries(INGREDIENTS.map((ing) => [ing.id, [[ing.name, ing.id, traps.includes(ing.id) ? trapPrice : price, 100000, bio] as Candidate]]));
    const prices: PriceData = {
      date: '2026-01-01',
      source: 'test',
      stores: {
        kaal: { url: 'https://kaal.example/', items: shelf(0, 1, 0.01) },
        puur: { url: 'https://puur.example/', items: shelf(1, 2, 25) },
      },
    };
    const wishes = prefs({ diets: ['vega'], dinners: 3, organic: true, stores: ['kaal', 'puur'] });
    const ids = plan(wishes, prices).recipeIds;
    expect(compare(ids, wishes.persons, true, wishes.stores, prices).best?.storeId).toBe('puur');
    const used = new Set(recipes(ids).flatMap((r) => r.ingredients.map(([id]) => id)));
    expect(traps.filter((id) => used.has(id))).toEqual([]);
  });

  it('is goedkoper dan een willekeurige week uit dezelfde recepten', () => {
    const wishes = prefs({ organic: false });
    const planned = compare(plan(wishes, PRICES).recipeIds, 2, false, wishes.stores, PRICES).best!.total;
    const first = eligible(wishes).slice(0, 5).map((r) => r.id);
    expect(planned).toBeLessThan(compare(first, 2, false, wishes.stores, PRICES).best!.total);
  });
});

describe('een recept wisselen', () => {
  it('biedt alleen recepten aan die passen en nog niet in de box zitten', () => {
    const wishes = prefs({ maxMinutes: 20 });
    const ids = plan(wishes, PRICES).recipeIds;
    const options = alternatives(ids, 0, wishes, PRICES);
    expect(options.length).toBeGreaterThan(0);
    for (const id of options) {
      expect(ids).not.toContain(id);
      expect(RECIPE_BY_ID[id].minutes).toBeLessThanOrEqual(20);
    }
  });
});

describe('een box in een link', () => {
  it('komt er hetzelfde uit als hij erin ging', () => {
    const state = { ...DEFAULT_STATE, persons: 3, dinners: 4, diets: ['vega', 'vis'] as Prefs['diets'], maxMinutes: 45, maxPans: 1, organic: false,
      mode: 'halen' as const, stores: ['ah', 'dirk'], recipes: ['nasi', 'shakshuka'], store: 'dirk' };
    expect(decodeState(encodeState(state))).toEqual(state);
  });
  it('valt bij onzin terug op de standaardkeuze', () => {
    expect(decodeState('p=99&n=-3&d=steen&t=7&s=marsmarkt&r=bestaat-niet&w=nergens')).toEqual({ ...DEFAULT_STATE, persons: 8, dinners: 1 });
    expect(decodeState('')).toEqual(DEFAULT_STATE);
  });
  it('laat bij bezorgen alleen winkels toe die bezorgen', () => {
    expect(decodeState('m=b&s=dirk.ah').stores).toEqual(['ah']);
  });
});
