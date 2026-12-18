import { describe, expect, it } from 'vitest';
import { INGREDIENT_BY_ID, PANTRY_BY_ID } from '../src/data/ingredients';
import { RECIPES, SERVES } from '../src/data/recipes';

/** De gezondheidsregels waar elk recept aan moet voldoen. */
const MIN_VEG_PER_PERSON = 250;
const MAX_MEAT_PER_PERSON = 125;
const MAX_FISH_PER_PERSON = 150;
const MAX_CHEESE_PER_PERSON = 65;
const FRESH_MEAT = ['rundergehakt', 'kipdijfilet', 'kipdrumsticks'];
const CHEESE = ['feta', 'mozzarella'];

/** Hoeveel moeite een recept hooguit mag kosten. */
const MAX_MINUTES = 45;
const MAX_PANS = 3;
/** Zoveel smaakmakers uit de voorraadkast heeft elk recept minstens, naast olie, zout en peper. */
const MIN_FLAVOURS = 2;
const BASICS = ['olie', 'zout', 'peper'];

/**
 * Het woord waaraan je in de stappen herkent dat iets van de lijst gebruikt wordt.
 * Staat iets hier niet, dan zoeken we op de naam van het ingrediënt zelf.
 */
const WORDS: Record<string, RegExp> = {
  ui: /\b(ui|uien|uitjes|uienjus)\b/,
  winterpeen: /wortel|winterpeen/,
  spinazie: /spinazie/,
  paprika: /\bpaprika\b/,
  tomaten: /\btomaten\b/,
  aardappelen: /aardappel/,
  bieten: /biet/,
  kool: /spitskool|\bkool\b/,
  mais: /\bmais\b/,
  'witte-bonen': /bonen/,
  'bruine-bonen': /bruine bonen/,
  linzen: /linzen/,
  'rode-linzen': /linzen/,
  pasta: /pasta/,
  rijst: /rijst/,
  couscous: /couscous/,
  eieren: /\b(ei|eieren)\b/,
  rundergehakt: /gehakt/,
  kipdijfilet: /\bkip\b/,
  kipdrumsticks: /\bkip\b/,
  zalm: /zalm/,
  makreel: /makreel/,
  witvis: /\bvis\b/,
  olie: /\bolie\b/,
  peper: /\bpeper\b/,
  bouillon: /bouillon/,
  kerrie: /\bkerrie\b/,
  italiaans: /Italiaanse kruiden/,
  pitten: /pitten/,
  meel: /\bmeel\b/,
};
const wordFor = (id: string): RegExp => WORDS[id] ?? new RegExp((INGREDIENT_BY_ID[id] ?? PANTRY_BY_ID[id]).name);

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

  it('heeft snelle recepten en recepten waar je de tijd voor neemt', () => {
    const vega = RECIPES.filter((r) => r.diet === 'vega');
    // Vijf, zodat ook wie 20 minuten kiest een week van vijf avonden kan vullen.
    expect(vega.filter((r) => r.minutes <= 20).length).toBeGreaterThanOrEqual(5);
    expect(vega.filter((r) => r.minutes <= 30).length).toBeGreaterThanOrEqual(12);
    expect(RECIPES.some((r) => r.oven)).toBe(true);
    expect(RECIPES.some((r) => r.pans === 3)).toBe(true);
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
        for (const [id, amount] of recipe.pantry) {
          expect(PANTRY_BY_ID[id], id).toBeDefined();
          expect(amount, id).toBeGreaterThan(0);
        }
        expect(new Set(recipe.ingredients.map(([id]) => id)).size).toBe(recipe.ingredients.length);
        expect(new Set(recipe.pantry.map(([id]) => id)).size).toBe(recipe.pantry.length);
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
        const cheese = recipe.ingredients.reduce((t, [id, qty]) => (CHEESE.includes(id) ? t + perPerson(id, qty) : t), 0);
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

      it(`is in hooguit ${MAX_MINUTES} minuten en ${MAX_PANS} pannen te maken`, () => {
        expect(recipe.minutes).toBeGreaterThan(0);
        expect(recipe.minutes).toBeLessThanOrEqual(MAX_MINUTES);
        expect(recipe.pans).toBeGreaterThanOrEqual(0);
        expect(recipe.pans).toBeLessThanOrEqual(MAX_PANS);
      });

      it('bouwt smaak op: smaakmakers uit de voorraadkast, niet alleen olie en zout', () => {
        const flavours = recipe.pantry.map(([id]) => id).filter((id) => !BASICS.includes(id));
        expect(flavours.length).toBeGreaterThanOrEqual(MIN_FLAVOURS);
        for (const basic of ['zout', 'peper']) expect(recipe.pantry.map(([id]) => id)).toContain(basic);
      });

      it('zegt in één zin waarom het lekker is', () => {
        expect(recipe.intro.length).toBeGreaterThanOrEqual(20);
        expect(recipe.intro.length).toBeLessThanOrEqual(110);
      });

      it('heeft duidelijke stappen met een kopje', () => {
        expect(recipe.steps.length).toBeGreaterThanOrEqual(4);
        expect(recipe.steps.length).toBeLessThanOrEqual(7);
        for (const [title, text] of recipe.steps) {
          expect(title.length, title).toBeGreaterThanOrEqual(4);
          expect(title.length, title).toBeLessThanOrEqual(26);
          expect(title, title).not.toMatch(/[.:]$/);
          expect(text.length, title).toBeGreaterThanOrEqual(40);
          expect(text.length, title).toBeLessThanOrEqual(420);
        }
        expect(new Set(recipe.steps.map(([title]) => title)).size).toBe(recipe.steps.length);
      });

      it('gebruikt in de stappen alles wat op de lijst staat', () => {
        const text = recipe.steps.map(([, step]) => step).join(' ');
        for (const [id] of [...recipe.ingredients, ...recipe.pantry]) {
          expect(text, `${recipe.id}: ${id} komt niet in de stappen voor`).toMatch(wordFor(id));
        }
      });

      it('zegt eerlijk of je de oven nodig hebt', () => {
        const text = recipe.steps.map(([, step]) => step).join(' ');
        expect(/\boven\b/.test(text)).toBe(recipe.oven === true);
      });

      it('noemt in de stappen geen hoeveelheden die niet meeschalen met het aantal personen', () => {
        for (const [, text] of recipe.steps) {
          // Water staat als {300 ml}; lepels en grammen staan in de lijst met ingrediënten.
          const plain = text.replace(/\{\d+ ml\}/g, '');
          expect(plain, text).not.toMatch(/[{}]/);
          expect(plain, text).not.toMatch(/\d\s*(eetlepels?|theelepels?|el|tl|gram|g|ml|liter|l|dl)\b/);
          expect(plain, text).not.toMatch(/\b(\d+|twee|drie|vier|zes|acht) (eieren|kuiltjes|stukken|broodjes|borden|kommen|blokjes|porties|helften)\b/);
        }
      });
    });
  }
});
