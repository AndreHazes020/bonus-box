import { describe, expect, it } from 'vitest';
import { INGREDIENTS } from '../src/data/ingredients';
import { RECIPE_BY_ID, type Recipe } from '../src/data/recipes';
import type { Candidate } from '../src/engine/match';
import { absentDiets, alternatives, capacity, eligible, neverOrganic, organicSomewhere, plan, repeats, score, varietyPenalty, type Prefs } from '../src/engine/plan';
import { compare, notOrganic, type PriceData } from '../src/engine/price';
import { ALL_STORES, DEFAULT_STATE, decodeState, encodeState } from '../src/engine/state';
import frozen from './fixtures/prices.json';

// Een vaste prijslijst, zodat deze tests niet omvallen als morgen de prijzen veranderen.
// Wat er elke dag binnenkomt wordt bewaakt in prices.test.ts.
const PRICES = frozen as unknown as PriceData;

const prefs = (over: Partial<Prefs> = {}): Prefs => ({ ...DEFAULT_STATE, ...over });
const recipes = (ids: string[]) => ids.map((id) => RECIPE_BY_ID[id]);
const ALL_DIETS: Prefs['diets'] = ['vega', 'vis', 'vlees'];
const ingredientsOf = (ids: string[]): string[] => [...new Set(recipes(ids).flatMap((r) => r.ingredients.map(([id]) => id)))];

/**
 * Een verzonnen winkel die alles verkoopt in een reuzenverpakking. Wat in `organic` staat
 * (of alles, als je niets opgeeft) is er biologisch, de rest alleen gangbaar. Per
 * ingrediënt kun je een eigen prijs zetten.
 */
function store(price: number, options: { organic?: string[]; prices?: Record<string, number> } = {}): PriceData['stores'][string] {
  const items = Object.fromEntries(INGREDIENTS.map((ing) => {
    const bio = !options.organic || options.organic.includes(ing.id) ? 1 : 0;
    return [ing.id, [[ing.name, ing.id, options.prices?.[ing.id] ?? price, 100000, bio] as Candidate]];
  }));
  return { url: 'https://winkel.example/', items };
}
const market = (stores: PriceData['stores']): PriceData => ({ date: '2026-01-01', source: 'test', stores });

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

  it('laat recepten uit de oven weg als je geen oven hebt', () => {
    const wishes = prefs({ oven: false, dinners: 7, diets: ALL_DIETS, organic: false });
    expect(eligible({ ...wishes, oven: true }, PRICES).some((r) => r.oven)).toBe(true);
    expect(eligible(wishes, PRICES).some((r) => r.oven)).toBe(false);
    const set = recipes(plan(wishes, PRICES).recipeIds);
    expect(set.length).toBe(7);
    expect(set.some((r) => r.oven)).toBe(false);
  });

  it('zegt eerlijk hoeveel avonden niet te vullen zijn als de wensen te streng zijn', () => {
    const wishes = prefs({ diets: ['vlees'], maxMinutes: 20, maxPans: 1, dinners: 5 });
    const result = plan(wishes, PRICES);
    expect(result.recipeIds.length).toBe(eligible(wishes, PRICES).length);
    expect(result.short).toBe(5 - eligible(wishes, PRICES).length);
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
    // Er zijn drie visrecepten van hooguit 25 minuten.
    const wishes = prefs({ diets: ['vis'], maxMinutes: 25, dinners: 2, organic: false });
    const pool = eligible(wishes, PRICES).map((r) => r.id);
    const first = plan(wishes, PRICES).recipeIds;
    const second = plan(wishes, PRICES, new Set(first)).recipeIds;
    expect(second.length).toBe(2);
    const fresh = pool.filter((id) => !first.includes(id)).length;
    expect(second.filter((id) => !first.includes(id)).length).toBe(Math.min(2, fresh));
  });

  it('blijft niet hangen in een week die met een andere start goedkoper kan', () => {
    // Zoekt zelf veel grondiger (60 willekeurige starts) en eist dat de planner daar dicht bij zit.
    const cases: Partial<Prefs>[] = [{}, { persons: 1, dinners: 3 }, { persons: 4, dinners: 7, stores: ALL_STORES }, { organic: false, dinners: 4 }, { diets: ALL_DIETS }, { diets: ALL_DIETS, organic: false, dinners: 6 }];
    for (const wishes of cases.map(prefs)) {
      const pool = eligible(wishes, PRICES);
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
    const set = recipes(plan(prefs({ dinners: 5, diets: ALL_DIETS }), PRICES).recipeIds);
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
        for (const diets of [DEFAULT_STATE.diets, ALL_DIETS]) {
          const wishes = prefs({ dinners, stores, diets, persons: 4 });
          const set = recipes(plan(wishes, PRICES).recipeIds);
          expect(varietyPenalty(set, wishes, dinners)).toBe(0);
          expect(repeats(set)).toBeLessThanOrEqual(1);
        }
      }
    }
  });

  it('kiest recepten die elkaars pakken opmaken: een losse gehaktschotel voor twee komt er niet alleen in', () => {
    const set = recipes(plan(prefs({ diets: ['vlees', 'vega'], dinners: 5 }), PRICES).recipeIds);
    const withMince = set.filter((r) => r.ingredients.some(([id]) => id === 'rundergehakt')).length;
    expect(withMince === 0 || withMince === 2).toBe(true);
  });

  it('is goedkoper dan een willekeurige week uit dezelfde recepten', () => {
    const wishes = prefs({ organic: false });
    const planned = compare(plan(wishes, PRICES).recipeIds, 2, false, wishes.stores, PRICES).best!.total;
    const first = eligible(wishes, PRICES).slice(0, 5).map((r) => r.id);
    expect(planned).toBeLessThan(compare(first, 2, false, wishes.stores, PRICES).best!.total);
  });
});

describe('alles biologisch', () => {
  const vega = (over: Partial<Prefs> = {}): Prefs => prefs({ diets: ['vega'], maxMinutes: 45, organic: true, ...over });
  // Bij "smal" zijn alleen de ingrediënten van deze twee recepten biologisch te koop.
  const narrow = ['linzenrijst', 'wortel-bonencreme'];

  it('plant de week voor de winkel waar alles biologisch is, niet voor een goedkopere winkel die niets biologisch heeft', () => {
    // "kaal" geeft eieren en feta bijna weg. Bij "puur" is alles biologisch, maar zijn eieren en feta onbetaalbaar.
    const traps = { eieren: 0.01, feta: 0.01 };
    const prices = market({ kaal: store(1, { organic: [], prices: traps }), puur: store(2, { prices: { eieren: 25, feta: 25 } }) });
    const wishes = vega({ dinners: 3, stores: ['kaal', 'puur'] });
    const ids = plan(wishes, prices).recipeIds;
    expect(compare(ids, wishes.persons, true, wishes.stores, prices).best?.storeId).toBe('puur');
    expect(ingredientsOf(ids).filter((id) => id in traps)).toEqual([]);
  });

  it('kiest alleen recepten waarvan elk product biologisch te koop is, hoe goedkoop de rest ook is', () => {
    // Eieren en tofu zijn hier niet biologisch, en kosten bijna niets.
    const plain = ['eieren', 'tofu'];
    const organic = INGREDIENTS.map((ing) => ing.id).filter((id) => !plain.includes(id));
    const prices = market({ eko: store(2, { organic, prices: { eieren: 0.01, tofu: 0.01 } }) });
    const wishes = vega({ dinners: 5, stores: ['eko'] });
    const ids = plan(wishes, prices).recipeIds;
    expect(ids.length).toBe(5);
    expect(ingredientsOf(ids).filter((id) => plain.includes(id))).toEqual([]);
    const best = compare(ids, wishes.persons, true, wishes.stores, prices).best!;
    expect(notOrganic(best)).toBe(0);
  });

  it('vult minder avonden als te weinig recepten helemaal biologisch kunnen', () => {
    const prices = market({ smal: store(2, { organic: ingredientsOf(narrow) }) });
    const result = plan(vega({ dinners: 5, stores: ['smal'] }), prices);
    expect(result.recipeIds.slice().sort()).toEqual(narrow);
    expect(result.short).toBe(3);
  });

  it('kiest de winkel waar de hele week biologisch kan, ook als een andere winkel veel goedkoper is', () => {
    const prices = market({ smal: store(0.5, { organic: ingredientsOf(narrow) }), breed: store(3) });
    const wishes = vega({ dinners: 4, stores: ['smal', 'breed'] });
    const result = plan(wishes, prices);
    expect(result).toMatchObject({ short: 0 });
    expect(result.recipeIds.length).toBe(4);
    const best = compare(result.recipeIds, wishes.persons, true, wishes.stores, prices).best!;
    expect(best.storeId).toBe('breed');
    expect(notOrganic(best)).toBe(0);
  });

  it('telt alleen recepten mee die bij één van de gekozen winkels helemaal biologisch kunnen', () => {
    const prices = market({
      smal: store(2, { organic: ingredientsOf(narrow) }),
      ander: store(2, { organic: ingredientsOf(['zuurkoolstamppot']) }),
    });
    const both = vega({ stores: ['smal', 'ander'] });
    expect(eligible(both, prices).map((r) => r.id).sort()).toEqual(['linzenrijst', 'wortel-bonencreme', 'zuurkoolstamppot']);
    // Een box komt van één winkel, dus er passen niet meer avonden in dan de ruimste winkel recepten heeft.
    expect(capacity(both, prices)).toBe(2);
    expect(capacity({ ...both, organic: false }, prices)).toBe(eligible({ ...both, organic: false }, prices).length);
    expect(eligible({ ...both, organic: false }, prices).length).toBeGreaterThan(10);
  });

  it('biedt bij wisselen alleen recepten aan waarmee de box bij één winkel helemaal biologisch blijft', () => {
    const prices = market({
      links: store(2, { organic: ingredientsOf([...narrow, 'dahl']) }),
      rechts: store(2, { organic: ingredientsOf(['zuurkoolstamppot', 'bietenstamppot']) }),
    });
    const wishes = vega({ dinners: 2, stores: ['links', 'rechts'] });
    expect(alternatives(narrow, 0, wishes, prices)).toEqual(['dahl']);
  });

  it('geeft op de echte prijzen een box waarvan bij de aangeraden winkel alles biologisch is', () => {
    const cases: Partial<Prefs>[] = [{}, { diets: ALL_DIETS }, { diets: ALL_DIETS, dinners: 7, persons: 4 }, { stores: ALL_STORES, dinners: 7 }, { stores: ['jumbo'] }, { stores: ['plus'] }, { diets: ['vis'], dinners: 2 }];
    for (const wishes of cases.map((c) => prefs({ organic: true, ...c }))) {
      const { recipeIds, short } = plan(wishes, PRICES);
      expect(short, JSON.stringify(wishes)).toBe(0);
      const best = compare(recipeIds, wishes.persons, true, wishes.stores, PRICES).best!;
      expect(notOrganic(best), `${best.storeId} ${JSON.stringify(wishes)}`).toBe(0);
    }
  });
});

describe('een soort eten die niet in de box kan', () => {
  const fish = ['zalm', 'tonijn', 'makreel', 'witvis'];
  const noFish = INGREDIENTS.map((ing) => ing.id).filter((id) => !fish.includes(id));
  // Bij "zonder" is vis niet biologisch te koop, bij "met" wel.
  const prices = market({ zonder: store(2, { organic: noFish }), met: store(3) });
  const offer = ['zonder', 'met'];
  const wishes = (over: Partial<Prefs> = {}): Prefs => prefs({ diets: ['vega', 'vis'], maxMinutes: 45, organic: true, dinners: 4, stores: ['zonder'], ...over });

  it('noemen we, met erbij dat het aan biologisch ligt en bij welke winkel het wel kan', () => {
    expect(recipes(plan(wishes(), prices).recipeIds).some((r) => r.diet === 'vis')).toBe(false);
    expect(absentDiets(wishes(), prices, offer)).toEqual([{ diet: 'vis', organic: true, possibleAt: ['met'] }]);
  });

  it('noemen we niet als het bij één van je winkels wel kan', () => {
    const both = wishes({ stores: ['zonder', 'met'] });
    expect(recipes(plan(both, prices).recipeIds).some((r) => r.diet === 'vis')).toBe(true);
    expect(absentDiets(both, prices, offer)).toEqual([]);
  });

  it('noemen we niet als je biologisch uitzet: dan kan het gewoon', () => {
    expect(absentDiets(wishes({ organic: false }), prices, offer)).toEqual([]);
  });

  it('leggen we niet bij biologisch als er binnen de kooktijd gewoon geen recept voor is', () => {
    // Geen enkel vleesrecept is klaar in 20 minuten, biologisch of niet.
    const quick = wishes({ diets: ['vega', 'vlees'], maxMinutes: 20, stores: ['met'], dinners: 2 });
    expect(eligible({ ...quick, organic: false }, prices).some((r) => r.diet === 'vlees')).toBe(false);
    expect(absentDiets(quick, prices, offer)).toEqual([{ diet: 'vlees', organic: false, possibleAt: [] }]);
  });
});

describe('een recept dat nergens helemaal biologisch te koop is', () => {
  it('herkennen we, zodat we dat bij het recept kunnen zeggen', () => {
    const noTuna = INGREDIENTS.map((ing) => ing.id).filter((id) => id !== 'tonijn');
    const prices = market({ een: store(2, { organic: noTuna }), twee: store(2, { organic: ['ui'] }) });
    expect(organicSomewhere(RECIPE_BY_ID['penne-tonijn'], prices)).toBe(false);
    expect(organicSomewhere(RECIPE_BY_ID['wortel-bonencreme'], prices)).toBe(true);
  });

  it('zeggen we erbij aan welk product het ligt', () => {
    const noTuna = INGREDIENTS.map((ing) => ing.id).filter((id) => id !== 'tonijn');
    const prices = market({ een: store(2, { organic: noTuna }), twee: store(2, { organic: ['ui'] }) });
    expect(neverOrganic(RECIPE_BY_ID['penne-tonijn'], prices)).toEqual(['tonijn']);
    expect(neverOrganic(RECIPE_BY_ID['wortel-bonencreme'], prices)).toEqual([]);
  });

  it('noemen we geen product als elk product wel ergens biologisch is, maar nooit allemaal bij één winkel', () => {
    const [first, ...rest] = ingredientsOf(['wortel-bonencreme']);
    const prices = market({ een: store(2, { organic: [first] }), twee: store(2, { organic: rest }) });
    expect(organicSomewhere(RECIPE_BY_ID['wortel-bonencreme'], prices)).toBe(false);
    expect(neverOrganic(RECIPE_BY_ID['wortel-bonencreme'], prices)).toEqual([]);
  });
});

describe('de keuzes waar je mee begint', () => {
  it('geven de goedkoopste biologische box: geen andere keuze van vlees, vis of vega is per maaltijd goedkoper', () => {
    const perMeal = (diets: Prefs['diets']): number => {
      const wishes = prefs({ diets, organic: true });
      const ids = plan(wishes, PRICES).recipeIds;
      return compare(ids, wishes.persons, true, wishes.stores, PRICES).best!.total / (wishes.persons * ids.length);
    };
    const start = perMeal(DEFAULT_STATE.diets);
    const others: Prefs['diets'][] = [['vega'], ['vis'], ['vlees'], ['vega', 'vis'], ['vega', 'vlees'], ['vis', 'vlees'], ALL_DIETS];
    for (const diets of others) expect(start, diets.join(' + ')).toBeLessThanOrEqual(perMeal(diets) + 1e-9);
  });

  it('laten ruimte voor recepten met drie pannen, de oven en drie kwartier', () => {
    expect(DEFAULT_STATE).toMatchObject({ maxMinutes: 45, maxPans: 3, oven: true });
  });

  it('staan op alles biologisch', () => {
    expect(DEFAULT_STATE.organic).toBe(true);
    const best = compare(plan(DEFAULT_STATE, PRICES).recipeIds, DEFAULT_STATE.persons, true, DEFAULT_STATE.stores, PRICES).best!;
    expect(notOrganic(best)).toBe(0);
  });

  it('veranderen niets aan een link die je al had: vlees en vis blijven erin', () => {
    expect(decodeState('d=vega.vis.vlees').diets).toEqual(ALL_DIETS);
  });
});

describe('een recept wisselen', () => {
  it('biedt alleen recepten aan die passen en nog niet in de box zitten', () => {
    const wishes = prefs({ maxMinutes: 20, dinners: 3 });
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
    const state = { ...DEFAULT_STATE, persons: 3, dinners: 4, diets: ['vega', 'vis'] as Prefs['diets'], maxMinutes: 30, maxPans: 1, oven: false, organic: false,
      mode: 'halen' as const, stores: ['ah', 'dirk'], recipes: ['nasi', 'shakshuka'], store: 'dirk', extras: ['olie', 'kerrie'] };
    expect(decodeState(encodeState(state))).toEqual(state);
  });
  it('leest het aantal pannen, ook uit een oudere link met twee pannen', () => {
    expect(decodeState('k=1').maxPans).toBe(1);
    expect(decodeState('k=2').maxPans).toBe(2);
    expect(decodeState('k=3').maxPans).toBe(3);
    expect(decodeState('k=7').maxPans).toBe(DEFAULT_STATE.maxPans);
  });
  it('gaat ervan uit dat je een oven hebt, tot je zegt van niet', () => {
    expect(decodeState('').oven).toBe(true);
    expect(decodeState('o=0').oven).toBe(false);
    expect(new URLSearchParams(encodeState(DEFAULT_STATE)).has('o')).toBe(false);
  });
  it('onthoudt uit de voorraadkast alleen wat bestaat, elk ding één keer', () => {
    expect(decodeState('x=kerrie.olie.kerrie.kaviaar').extras).toEqual(['olie', 'kerrie']);
    expect(decodeState('').extras).toEqual([]);
    expect(new URLSearchParams(encodeState(DEFAULT_STATE)).has('x')).toBe(false);
  });
  it('valt bij onzin terug op de standaardkeuze', () => {
    expect(decodeState('p=99&n=-3&d=steen&t=7&s=marsmarkt&r=bestaat-niet&w=nergens')).toEqual({ ...DEFAULT_STATE, persons: 8, dinners: 1 });
    expect(decodeState('')).toEqual(DEFAULT_STATE);
  });
  it('laat bij bezorgen alleen winkels toe die bezorgen', () => {
    expect(decodeState('m=b&s=dirk.ah').stores).toEqual(['ah']);
  });
});
