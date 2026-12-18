import { describe, expect, it } from 'vitest';
import { RECIPE_BY_ID } from '../src/data/recipes';
import { computeExample, exampleFor, EXAMPLE_STATES } from '../src/engine/example';
import { plan } from '../src/engine/plan';
import type { PriceData } from '../src/engine/price';
import { DEFAULT_STATE, encodeState } from '../src/engine/state';
import frozen from './fixtures/prices.json';

const PRICES = frozen as unknown as PriceData;

describe('de boxen die we vooraf uitrekenen', () => {
  const example = computeExample(PRICES);
  const diets = (ids: string[]): string[] => [...new Set(ids.map((id) => RECIPE_BY_ID[id].diet))].sort();

  it('zijn de standaardbox, die box met vlees en vis erbij, en die box niet biologisch', () => {
    expect(encodeState(EXAMPLE_STATES.organic)).toBe(encodeState(DEFAULT_STATE));
    expect(EXAMPLE_STATES.mixed).toEqual({ ...DEFAULT_STATE, diets: ['vega', 'vis', 'vlees'] });
    expect(EXAMPLE_STATES.plain).toEqual({ ...DEFAULT_STATE, organic: false });
  });

  it('zijn precies wat de planner voor die keuzes geeft', () => {
    for (const key of ['organic', 'mixed', 'plain'] as const) {
      expect(example[key], key).toEqual(plan(EXAMPLE_STATES[key], PRICES).recipeIds);
      expect(example[key].length, key).toBe(DEFAULT_STATE.dinners);
    }
  });

  it('hebben vlees en vis alleen in de box waar je die bij koos', () => {
    expect(diets(example.organic)).toEqual(['vega']);
    expect(diets(example.mixed)).toEqual(['vega', 'vis', 'vlees']);
    expect(diets(example.plain)).toEqual(['vega']);
  });

  it('gebruiken we alleen voor precies die keuzes', () => {
    expect(exampleFor(DEFAULT_STATE, example)).toBe(example.organic);
    expect(exampleFor({ ...DEFAULT_STATE, diets: ['vega', 'vis', 'vlees'] }, example)).toBe(example.mixed);
    expect(exampleFor({ ...DEFAULT_STATE, organic: false }, example)).toBe(example.plain);
    expect(exampleFor({ ...DEFAULT_STATE, persons: 3 }, example)).toBeNull();
    expect(exampleFor({ ...DEFAULT_STATE, stores: ['ah'] }, example)).toBeNull();
    expect(exampleFor({ ...DEFAULT_STATE, oven: false }, example)).toBeNull();
  });

  it('gebruiken we ook als je iets uit de voorraadkast toevoegt: de recepten blijven dezelfde', () => {
    expect(exampleFor({ ...DEFAULT_STATE, extras: ['olie'] }, example)).toBe(example.organic);
  });
});
