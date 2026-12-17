import { describe, expect, it } from 'vitest';
import { INGREDIENT_BY_ID, PANTRY } from '../src/data/ingredients';
import { RECIPES, SERVES } from '../src/data/recipes';

/** De gezondheidsregels waar elk recept aan moet voldoen. */
const MIN_VEG_PER_PERSON = 250;
const MAX_MEAT_PER_PERSON = 125;
const MAX_FISH_PER_PERSON = 150;
const MAX_CHEESE_PER_PERSON = 60;
const FRESH_MEAT = ['rundergehakt', 'kipdijfilet', 'kipdrumsticks'];
const CHEESE = ['feta'];

const perPerson = (id: string, qty: number): number => {
  const ing = INGREDIENT_BY_ID[id];
  const grams = ing.unit === 'st' ? qty * (ing.gPerSt ?? 0) : qty;
  return (grams * (ing.edible ?? 1)) / SERVES;
};

describe('de receptenset', () => {
  it('heeft unieke recepten en genoeg keus per soort', () => {
    const ids = RECIPES.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const diet of ['vega', 'vis', 'vlees'] as const) {
      expect(RECIPES.filter((r) => r.diet === diet).length).toBeGreaterThanOrEqual(7);
    }
  });

  for (const recipe of RECIPES) {
    describe(recipe.title, () => {
      const sum = (kinds: string[]): number =>
        recipe.ingredients.reduce((total, [id, qty]) => (kinds.includes(INGREDIENT_BY_ID[id].kind) ? total + perPerson(id, qty) : total), 0);

      it('gebruikt alleen bekende ingrediënten en voorraadkastspullen', () => {
        for (const [id, qty] of recipe.ingredients) {
          expect(INGREDIENT_BY_ID[id], id).toBeDefined();
          expect(qty).toBeGreaterThan(0);
        }
        for (const key of recipe.pantry) expect(PANTRY[key], key).toBeDefined();
        expect(new Set(recipe.ingredients.map(([id]) => id)).size).toBe(recipe.ingredients.length);
      });

      it(`heeft minstens ${MIN_VEG_PER_PERSON} gram groente per persoon`, () => {
        expect(sum(['groente'])).toBeGreaterThanOrEqual(MIN_VEG_PER_PERSON);
      });

      it('gebruikt alleen volkoren granen', () => {
        for (const [id] of recipe.ingredients) {
          const ing = INGREDIENT_BY_ID[id];
          if (ing.kind === 'graan') expect(ing.wholegrain, id).toBe(true);
        }
      });

      it('heeft geen bewerkt vlees en niet te veel vlees, vis of kaas', () => {
        for (const [id] of recipe.ingredients) {
          if (INGREDIENT_BY_ID[id].kind === 'vlees') expect(FRESH_MEAT, id).toContain(id);
        }
        expect(sum(['vlees'])).toBeLessThanOrEqual(MAX_MEAT_PER_PERSON);
        expect(sum(['vis'])).toBeLessThanOrEqual(MAX_FISH_PER_PERSON);
        const cheese = recipe.ingredients.reduce((t, [id, qty]) => (CHEESE.includes(id) ? t + qty / SERVES : t), 0);
        expect(cheese).toBeLessThanOrEqual(MAX_CHEESE_PER_PERSON);
      });

      it('klopt met het soort eten dat erbij staat', () => {
        const kinds = recipe.ingredients.map(([id]) => INGREDIENT_BY_ID[id].kind);
        const diet = kinds.includes('vlees') ? 'vlees' : kinds.includes('vis') ? 'vis' : 'vega';
        expect(recipe.diet).toBe(diet);
      });

      it('heeft eiwit uit peulvruchten, ei, zuivel, vis of vlees', () => {
        const kinds = recipe.ingredients.map(([id]) => INGREDIENT_BY_ID[id].kind);
        expect(kinds.some((k) => ['peulvrucht', 'ei', 'zuivel', 'vis', 'vlees'].includes(k))).toBe(true);
      });

      it('is in hooguit 45 minuten en 2 pannen te maken, met duidelijke stappen', () => {
        expect(recipe.minutes).toBeGreaterThan(0);
        expect(recipe.minutes).toBeLessThanOrEqual(45);
        expect(recipe.pans).toBeGreaterThanOrEqual(0);
        expect(recipe.pans).toBeLessThanOrEqual(2);
        expect(recipe.steps.length).toBeGreaterThanOrEqual(3);
      });
    });
  }
});
