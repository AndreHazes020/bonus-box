import { describe, expect, it } from 'vitest';
import { INGREDIENTS, INGREDIENT_BY_ID } from '../src/data/ingredients';
import { PRICES } from '../src/data/prices';
import { STORES } from '../src/data/stores';
import { plan } from '../src/engine/plan';
import { compare } from '../src/engine/price';
import { DEFAULT_STATE } from '../src/engine/state';

/**
 * Bewaakt de prijzen die binnenkomen. Als deze test faalt, gaat de nieuwe
 * prijslijst niet live en blijft de site op de vorige staan.
 */
describe('de laatste prijslijst', () => {
  it('levert voor de standaardkeuzes een complete box op voor een geloofwaardig bedrag', () => {
    for (const organic of [true, false]) {
      const wishes = { ...DEFAULT_STATE, organic };
      const { recipeIds, short } = plan(wishes, PRICES);
      expect(short).toBe(0);
      const best = compare(recipeIds, wishes.persons, organic, wishes.stores, PRICES).best;
      expect(best?.missing).toBe(0);
      const perMeal = (best?.total ?? 0) / (wishes.persons * recipeIds.length);
      expect(perMeal).toBeGreaterThan(1);
      expect(perMeal).toBeLessThan(6);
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

      it('heeft alleen geloofwaardige prijzen en maten', () => {
        expect(store.url).toMatch(/^https:\/\//);
        for (const [ingId, cands] of Object.entries(store.items)) {
          const ing = INGREDIENT_BY_ID[ingId];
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
