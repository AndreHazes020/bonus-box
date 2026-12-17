import { describe, expect, it } from 'vitest';
import type { Candidate } from '../src/engine/match';
import { basketFor, compare, needsOf, packsFor, pickProduct, recommend, type PriceData } from '../src/engine/price';

const c = (name: string, price: number, qty: number, bio: 0 | 1 = 0): Candidate => [name, name, price, qty, bio];

describe('hoeveel verpakkingen', () => {
  it('koopt er altijd minstens één', () => expect(packsFor(50, 500)).toBe(1));
  it('rondt naar boven af', () => expect(packsFor(600, 500)).toBe(2));
  it('koopt geen extra pak voor een tekort tot 10%', () => {
    expect(packsFor(440, 400)).toBe(1);
    expect(packsFor(460, 400)).toBe(2);
  });
  it('koopt twee blikken als je er anderhalf nodig hebt', () => expect(packsFor(1.5, 1)).toBe(2));
});

describe('wat de recepten samen nodig hebben', () => {
  it('telt hetzelfde ingrediënt uit meerdere recepten op en schaalt mee met het aantal personen', () => {
    const needs = needsOf(['spaghetti-bolognese', 'chili-con-carne'], 4);
    expect(needs.get('rundergehakt')).toEqual({ need: 600, recipes: ['spaghetti-bolognese', 'chili-con-carne'] });
    expect(needs.get('pasta')?.need).toBe(320);
  });
});

describe('het voordeligste product', () => {
  const cands = [c('groot', 1.45, 1500), c('klein', 0.99, 1000), c('bio', 1.19, 500, 1)];
  it('kiest de verpakking die voor deze hoeveelheid het minst kost', () => {
    expect(pickProduct(cands, 300, false)?.cand[0]).toBe('klein');
    expect(pickProduct(cands, 1400, false)?.cand[0]).toBe('groot');
  });
  it('kiest biologisch als dat gevraagd is en er is', () => {
    expect(pickProduct(cands, 300, true)).toEqual({ cand: cands[2], packs: 1 });
    expect(pickProduct(cands, 1200, true)?.packs).toBe(3);
  });
  it('valt terug op gangbaar als er geen biologisch is', () => {
    expect(pickProduct([c('gewoon', 1, 500)], 300, true)?.cand[0]).toBe('gewoon');
  });
  it('geeft niets terug als de winkel het niet heeft', () => {
    expect(pickProduct(undefined, 300, true)).toBeNull();
    expect(pickProduct([], 300, true)).toBeNull();
  });
});

const prices: PriceData = {
  date: '2026-01-01',
  source: 'test',
  stores: {
    duur: { url: 'https://duur.example/', items: { rundergehakt: [c('Bio gehakt', 6, 300, 1)], pasta: [c('Bio spaghetti', 1, 500, 1)], ui: [c('Bio ui', 1.2, 500, 1)] } },
    goedkoop: { url: 'https://goedkoop.example/', items: { rundergehakt: [c('Gehakt', 4, 300)], pasta: [c('Spaghetti', 0.9, 500)], ui: [c('Ui', 1, 1000)] } },
    half: { url: 'https://half.example/', items: { rundergehakt: [c('Gehakt', 3, 300)] } },
  },
};
// Alleen de ingrediënten die in de testprijzen staan tellen mee in deze controles.
const only = (ids: string[], storeId: string, organic: boolean) => {
  const basket = basketFor(storeId, ids, 2, organic, prices);
  return basket.lines.filter((l) => ['rundergehakt', 'pasta', 'ui'].includes(l.ing.id));
};

describe('de bon van één winkel', () => {
  it('rekent restjes uit en plakt de winkel voor de link', () => {
    const [gehakt] = only(['spaghetti-bolognese'], 'goedkoop', false);
    expect(gehakt).toMatchObject({ need: 150, packs: 1, cost: 4, bought: 300, leftover: 150 });
    expect(gehakt.product?.url).toBe('https://goedkoop.example/Gehakt');
  });
  it('maakt een pak op als twee recepten het delen', () => {
    const [gehakt] = only(['spaghetti-bolognese', 'chili-con-carne'], 'goedkoop', false);
    expect(gehakt).toMatchObject({ need: 300, packs: 1, leftover: 0 });
  });
  it('schat de prijs als de winkel iets niet heeft en telt dat als gemis', () => {
    const basket = basketFor('half', ['spaghetti-bolognese'], 2, false, prices);
    const spaghetti = basket.lines.find((l) => l.ing.id === 'pasta');
    expect(spaghetti?.product).toBeNull();
    expect(spaghetti?.cost).toBe(1);
    expect(basket.missing).toBeGreaterThan(0);
  });
  it('houdt bij welk deel van het geld je opeet', () => {
    const basket = basketFor('goedkoop', ['spaghetti-bolognese'], 2, false, prices);
    expect(basket.used).toBeGreaterThan(0);
    expect(basket.used).toBeLessThan(1);
    expect(basket.waste).toBeGreaterThan(0);
  });
});

describe('de winkel die we aanraden', () => {
  const bill = (total: number, bioLines: number, missing = 0) => ({ total, missing, bioLines, lineCount: 10 });

  it('is met biologisch de winkel waar alles biologisch is, ook als een winkel met bijna alles goedkoper is', () => {
    const bijna = bill(20, 9);
    const alles = bill(25, 10);
    expect(recommend([bijna, alles], true)).toBe(alles);
  });
  it('is van de winkels met evenveel biologisch de goedkoopste', () => {
    const duur = bill(25, 10);
    const goedkoop = bill(22, 10);
    expect(recommend([duur, bill(18, 7), goedkoop], true)).toBe(goedkoop);
  });
  it('is bij evenveel biologisch de winkel die alles verkoopt', () => {
    const mist = bill(20, 8, 2);
    const heeft = bill(24, 8);
    expect(recommend([mist, heeft], true)).toBe(heeft);
  });
  it('is zonder biologisch de goedkoopste winkel die alles verkoopt', () => {
    const mist = bill(20, 0, 1);
    const heeft = bill(24, 0);
    expect(recommend([mist, heeft, bill(26, 10)], false)).toBe(heeft);
  });
  it('bestaat niet zonder winkels', () => expect(recommend([], true)).toBeNull());
});

describe('winkels vergelijken', () => {
  it('zet met biologisch de winkel met het meeste biologisch bovenaan, niet de goedkoopste', () => {
    const { baskets } = compare(['spaghetti-bolognese'], 2, true, ['goedkoop', 'duur'], prices);
    expect(baskets.map((b) => b.storeId)).toEqual(['duur', 'goedkoop']);
  });
  it('zet zonder biologisch de winkel die alles verkoopt bovenaan', () => {
    const { baskets } = compare(['spaghetti-bolognese'], 2, false, ['half', 'duur', 'goedkoop'], prices);
    expect(baskets.map((b) => b.storeId)).toEqual(['goedkoop', 'duur', 'half']);
  });
  it('raadt zonder biologisch de goedkoopste complete winkel aan', () => {
    const { best, baskets } = compare(['spaghetti-bolognese'], 2, false, ['duur', 'goedkoop'], prices);
    expect(best?.storeId).toBe('goedkoop');
    expect(baskets.map((b) => b.storeId)).toEqual(['goedkoop', 'duur']);
  });
  it('raadt met biologisch de winkel aan die het ook echt biologisch heeft', () => {
    const { best } = compare(['spaghetti-bolognese'], 2, true, ['duur', 'goedkoop'], prices);
    expect(best?.storeId).toBe('duur');
  });
  it('zegt welke winkel het goedkoopst is, ook als we een andere aanraden', () => {
    const { best, cheapest } = compare(['spaghetti-bolognese'], 2, true, ['duur', 'goedkoop'], prices);
    expect(best?.storeId).toBe('duur');
    expect(cheapest?.storeId).toBe('goedkoop');
  });
  it('noemt de aangeraden winkel ook de goedkoopste als geen winkel goedkoper is', () => {
    const { best, cheapest } = compare(['spaghetti-bolognese'], 2, false, ['duur', 'goedkoop'], prices);
    expect(cheapest).toBe(best);
  });
  it('kent geen beste winkel zonder recepten of winkels', () => {
    expect(compare([], 2, true, ['duur'], prices)).toMatchObject({ best: null, cheapest: null });
    expect(compare(['spaghetti-bolognese'], 2, true, ['bestaat-niet'], prices)).toMatchObject({ best: null, cheapest: null });
  });
});
