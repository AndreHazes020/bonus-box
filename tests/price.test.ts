import { describe, expect, it } from 'vitest';
import type { Candidate } from '../src/engine/match';
import { RECIPES } from '../src/data/recipes';
import { basketFor, compare, needsOf, packsFor, pantryLines, pantryOf, pickProduct, quote, quoter, recommend, type PriceData } from '../src/engine/price';
import frozen from './fixtures/prices.json';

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

describe('wat de week uit de voorraadkast vraagt', () => {
  const need = (ids: string[], persons: number, id: string) => pantryOf(ids, persons).find((n) => n.item.id === id);

  it('telt de lepels van de recepten op en rekent mee met het aantal personen', () => {
    // Bolognese en chili vragen elk 1 eetlepel olie (3 theelepels) voor twee personen.
    expect(need(['spaghetti-bolognese', 'chili-con-carne'], 2, 'olie')).toMatchObject({ amount: 6, recipes: ['spaghetti-bolognese', 'chili-con-carne'] });
    expect(need(['spaghetti-bolognese', 'chili-con-carne'], 4, 'olie')?.amount).toBe(12);
    expect(need(['spaghetti-bolognese', 'chili-con-carne'], 4, 'italiaans')).toMatchObject({ amount: 4, recipes: ['spaghetti-bolognese'] });
  });

  it('noemt alles één keer, in de volgorde van de voorraadkast', () => {
    const ids = pantryOf(['spaghetti-bolognese', 'chili-con-carne'], 2).map((n) => n.item.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.slice(0, 4)).toEqual(['olie', 'zout', 'peper', 'bouillon']);
    expect(ids).toContain('kaneel');
  });

  it('vraagt niets zonder recepten', () => {
    expect(pantryOf([], 2)).toEqual([]);
    expect(pantryOf(['bestaat-niet'], 2)).toEqual([]);
  });
});

// Een winkel met een paar dingen uit de voorraadkast. De flesjes sojasaus zijn expres piepklein.
const shop: PriceData = {
  date: '2026-01-01',
  source: 'test',
  stores: {
    kast: {
      url: 'https://kast.example/',
      items: {
        olie: [c('Olie klein', 1.5, 250), c('Bio olie', 2.4, 1000, 1), c('Olie groot', 2, 1000)],
        italiaans: [c('Italiaanse kruiden', 0.9, 10)],
        azijn: [c('Azijn', 0.6, 750)],
        sojasaus: [c('Sojasaus mini', 1, 10)],
        zout: [c('Zout', 0.5, 1000)],
      },
    },
    olieduur: { url: 'https://olieduur.example/', items: { olie: [c('Dure olie', 9, 1000)], azijn: [c('Azijn', 0.6, 750)] } },
  },
};

describe('iets uit de voorraadkast erbij kopen', () => {
  const line = (id: string, organic = true, persons = 2) => pantryLines('kast', ['spaghetti-bolognese'], persons, organic, shop).find((l) => l.item.id === id)!;

  it('rekent lepels om naar wat je van een verpakking gebruikt', () => {
    // 1 eetlepel olie is 3 theelepels van 5 ml; een theelepel Italiaanse kruiden weegt 1 gram.
    expect(line('olie')).toMatchObject({ amount: 3, uses: 15 });
    expect(line('italiaans')).toMatchObject({ amount: 2, uses: 2 });
  });

  it('kiest biologisch als de winkel dat heeft', () => {
    expect(line('olie')).toMatchObject({ packs: 1, cost: 2.4 });
    expect(line('olie').product).toMatchObject({ name: 'Bio olie', bio: true, url: 'https://kast.example/Bio olie' });
  });

  it('neemt het gewone product als de winkel het niet biologisch verkoopt', () => {
    expect(line('italiaans').product).toMatchObject({ name: 'Italiaanse kruiden', bio: false });
  });

  it('kiest zonder biologisch de goedkoopste verpakking waar je mee uitkomt', () => {
    expect(line('olie', false).product?.name).toBe('Olie klein');
  });

  it('koopt er twee als je aan één niet genoeg hebt', () => {
    // 1 theelepel sojasaus voor twee personen is 5 ml; voor acht personen 20 ml.
    expect(line('sojasaus', true, 8)).toMatchObject({ uses: 20, packs: 2, cost: 2 });
  });

  it('koopt van zout gewoon één pak', () => {
    expect(line('zout')).toMatchObject({ packs: 1, cost: 0.5 });
  });

  it('zegt het als de winkel iets niet verkoopt, en rekent er dan niets voor', () => {
    expect(line('bouillon')).toMatchObject({ product: null, packs: 0, cost: 0, worth: 0 });
  });

  it('rekent uit voor hoeveel geld je deze week van de verpakking gebruikt', () => {
    // 15 ml uit een fles van een liter van € 2,40.
    expect(line('olie').worth).toBeCloseTo(0.036, 5);
    // 2 gram uit een potje van 10 gram van € 0,90.
    expect(line('italiaans').worth).toBeCloseTo(0.18, 5);
    // 20 ml uit twee flesjes van 10 ml: je maakt ze helemaal op.
    expect(line('sojasaus', true, 8).worth).toBeCloseTo(2, 5);
  });
});

describe('de bon met de voorraadkast erbij', () => {
  const plain = basketFor('kast', ['spaghetti-bolognese'], 2, true, shop);

  it('noemt alles wat de week uit de voorraadkast vraagt', () => {
    expect(plain.pantry.map((l) => l.item.id)).toEqual(['olie', 'zout', 'peper', 'bouillon', 'italiaans', 'azijn', 'sojasaus', 'tomatenpuree']);
  });

  it('rekent niets voor de voorraadkast zolang je niets aantikt', () => {
    expect(plain.extras).toEqual([]);
    expect(plain.extrasTotal).toBe(0);
    expect(plain.sum).toBe(plain.total);
  });

  it('telt wat je aantikt apart op, naast het bedrag van de box', () => {
    const more = basketFor('kast', ['spaghetti-bolognese'], 2, true, shop, undefined, ['olie', 'italiaans']);
    expect(more.extras.map((l) => l.item.id)).toEqual(['olie', 'italiaans']);
    expect(more.extrasTotal).toBeCloseTo(3.3);
    expect(more.total).toBe(plain.total);
    expect(more.sum).toBeCloseTo(plain.total + 3.3);
  });

  it('laat weg wat de recepten niet vragen en wat de winkel niet verkoopt', () => {
    const more = basketFor('kast', ['spaghetti-bolognese'], 2, true, shop, undefined, ['kerrie', 'bouillon', 'azijn']);
    expect(more.extras.map((l) => l.item.id)).toEqual(['azijn']);
  });

  it('houdt de voorraadkast buiten de telling van wat biologisch is', () => {
    const more = basketFor('kast', ['spaghetti-bolognese'], 2, true, shop, undefined, ['italiaans', 'azijn']);
    expect(more).toMatchObject({ lineCount: plain.lineCount, bioLines: plain.bioLines, missing: plain.missing });
  });

  it('telt de voorraadkast mee als we winkels op prijs vergelijken', () => {
    const order = (extras: string[]) => compare(['spaghetti-bolognese'], 2, false, ['kast', 'olieduur'], shop, extras).baskets.map((b) => b.storeId);
    // Zonder olie kosten beide winkels evenveel; met de dure olie erbij is "kast" voordeliger.
    expect(compare(['spaghetti-bolognese'], 2, false, ['olieduur', 'kast'], shop, ['olie']).best?.storeId).toBe('kast');
    expect(order(['olie'])).toEqual(['kast', 'olieduur']);
    expect(compare(['spaghetti-bolognese'], 2, false, ['olieduur', 'kast'], shop, ['olie']).cheapest?.storeId).toBe('kast');
  });
});

describe('de snelle rekenaar van de planner', () => {
  // De planner rekent duizenden weken door. Dat doet hij met een rekenaar die onthoudt wat een
  // hoeveelheid van een ingrediënt kost. Die moet op precies dezelfde bon uitkomen als de gewone.
  const real = frozen as unknown as PriceData;
  let state = 11;
  const roll = (): number => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
  const week = (size: number) => {
    const rest = RECIPES.slice();
    return Array.from({ length: size }, () => rest.splice(Math.floor(roll() * rest.length), 1)[0]);
  };

  it('komt voor elke week bij elke winkel op dezelfde optelsom uit als de gewone bon', () => {
    for (const storeId of Object.keys(real.stores)) {
      for (const organic of [true, false]) {
        for (const persons of [1, 2, 5]) {
          const fast = quoter(storeId, persons, organic, real);
          for (let i = 0; i < 12; i++) {
            const set = week(1 + Math.floor(roll() * 7));
            const slow = quote(storeId, needsOf(set.map((r) => r.id), persons), organic, real);
            const got = fast(set);
            const label = `${storeId} ${organic} ${persons} ${set.map((r) => r.id).join(' ')}`;
            expect(got.total, label).toBeCloseTo(slow.total, 6);
            expect(got.waste, label).toBeCloseTo(slow.waste, 6);
            expect(got.used, label).toBeCloseTo(slow.used, 6);
            expect([got.missing, got.bioLines, got.lineCount], label).toEqual([slow.missing, slow.bioLines, slow.lineCount]);
          }
        }
      }
    }
  });

  it('geeft dezelfde uitkomst als je dezelfde week nog eens vraagt, of in een andere volgorde', () => {
    const fast = quoter('ah', 2, true, real);
    const set = week(5);
    const first = fast(set);
    expect(fast(set)).toEqual(first);
    expect(fast(set.slice().reverse()).total).toBeCloseTo(first.total, 6);
  });

  it('rekent niets voor een lege week of een winkel die niet bestaat', () => {
    expect(quoter('ah', 2, true, real)([])).toMatchObject({ total: 0, lineCount: 0 });
    expect(quoter('nergens', 2, false, real)(week(2)).missing).toBeGreaterThan(0);
  });
});
