import { describe, expect, it } from 'vitest';
import { INGREDIENTS, INGREDIENT_BY_ID, PANTRY, PANTRY_BY_ID } from '../src/data/ingredients';
import { PRICES } from '../src/data/prices';
import { STORES } from '../src/data/stores';
import { EXAMPLE_STATES } from '../src/engine/example';
import { capacity, plan } from '../src/engine/plan';
import { compare, notOrganic } from '../src/engine/price';
import { MAX_DINNERS } from '../src/engine/state';

/**
 * Bewaakt de prijzen die binnenkomen. Als deze test faalt, gaat de nieuwe
 * prijslijst niet live en blijft de site op de vorige staan.
 */
describe('de laatste prijslijst', () => {
  it('levert voor de keuzes op de homepage een complete box op voor een geloofwaardig bedrag', () => {
    for (const [name, wishes] of Object.entries(EXAMPLE_STATES)) {
      const { recipeIds, short } = plan(wishes, PRICES);
      expect(short, name).toBe(0);
      const best = compare(recipeIds, wishes.persons, wishes.organic, wishes.stores, PRICES).best;
      expect(best?.missing, name).toBe(0);
      const perMeal = (best?.total ?? 0) / (wishes.persons * recipeIds.length);
      expect(perMeal, name).toBeGreaterThan(1);
      expect(perMeal, name).toBeLessThan(6);
    }
  });

  it('maakt een biologische box waarin ook echt elk product biologisch is', () => {
    for (const wishes of [EXAMPLE_STATES.organic, EXAMPLE_STATES.mixed]) {
      const best = compare(plan(wishes, PRICES).recipeIds, wishes.persons, true, wishes.stores, PRICES).best;
      expect(best && notOrganic(best)).toBe(0);
    }
  });

  it('heeft voor elke supermarkt die bezorgt genoeg recepten die helemaal biologisch kunnen', () => {
    for (const store of STORES.filter((s) => s.delivers)) {
      expect(capacity({ ...EXAMPLE_STATES.organic, stores: [store.id] }, PRICES), store.name).toBeGreaterThanOrEqual(MAX_DINNERS);
    }
  });


  it('heeft een datum en de drie bezorgende supermarkten', () => {
    expect(PRICES.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    for (const store of STORES.filter((s) => s.delivers)) expect(PRICES.stores[store.id], store.name).toBeDefined();
  });

  for (const [storeId, store] of Object.entries(PRICES.stores)) {
    describe(storeId, () => {
      it('kent bijna alle ingrediënten', () => {
        const found = INGREDIENTS.filter((ing) => store.items[ing.id]?.length).length;
        expect(found / INGREDIENTS.length).toBeGreaterThanOrEqual(0.85);
      });

      it('kent bijna alles uit de voorraadkast', () => {
        const found = PANTRY.filter((item) => store.items[item.id]?.length).length;
        expect(found / PANTRY.length).toBeGreaterThanOrEqual(0.85);
      });

      it('heeft alleen geloofwaardige prijzen en maten', () => {
        expect(store.url).toMatch(/^https:\/\//);
        for (const [ingId, cands] of Object.entries(store.items)) {
          const ing = INGREDIENT_BY_ID[ingId] ?? PANTRY_BY_ID[ingId];
          expect(ing, ingId).toBeDefined();
          for (const [name, link, price, qty, bio] of cands) {
            expect(name.length).toBeGreaterThan(2);
            expect(link.length).toBeGreaterThan(0);
            expect([0, 1]).toContain(bio);
            const perUnit = (price / qty) * (ing.unit === 'st' ? 1 : 1000);
            expect(perUnit, `${name} bij ${storeId}`).toBeGreaterThanOrEqual(ing.match.ppu[0]);
            expect(perUnit, `${name} bij ${storeId}`).toBeLessThanOrEqual(ing.match.ppu[1]);
          }
        }
      });
    });
  }
});
