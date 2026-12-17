import { describe, expect, it } from 'vitest';
import { INGREDIENT_BY_ID } from '../src/data/ingredients';
import { findCandidates, matches, shortlist, type RawProduct } from '../src/engine/match';
import { core, isBio, norm } from '../src/engine/text';

const hit = (id: string, name: string): boolean => matches(INGREDIENT_BY_ID[id], norm(name));

describe('namen vergelijkbaar maken', () => {
  it('haalt hoofdletters, accenten en leestekens weg', () => {
    expect(norm("AH Biologisch Maïskorrels")).toBe('ah biologisch maiskorrels');
    expect(norm("G'woon Rode bieten")).toBe('g woon rode bieten');
    expect(norm('BIO+ Kokosmelk')).toBe('bio kokosmelk');
  });
  it('houdt de kern over zonder merk, maat en verpakking', () => {
    expect(core(norm('AH Biologisch Winterpeen'))).toBe('winterpeen');
    expect(core(norm('Jumbo Gele Uien van Goede Aarde 1 kg'))).toBe('gele uien');
    expect(core(norm('Neutraal Champignons wit voordeelverpakking'))).toBe('champignons wit');
  });
  it('herkent biologisch', () => {
    expect(isBio(norm('Bio+ Biologische uien'))).toBe(true);
    expect(isBio(norm('Jumbo Rode Paprika Biologisch'))).toBe(true);
    expect(isBio(norm('AH Gele uien'))).toBe(false);
    expect(isBio(norm('Vuilniszakken biologisch afbreekbaar'))).toBe(false);
  });
});

describe('producten bij ingrediënten zoeken', () => {
  const yes: [string, string][] = [
    ['ui', 'AH Biologisch Gele uien'],
    ['ui', '1 de Beste Uien'],
    ['winterpeen', 'Jumbo Biologische Wortelen 750 g'],
    ['paprika', 'PLUS Paprikamix'],
    ['courgette', 'Biologisch PLUS Courgette groen'],
    ['champignons', '1 de Beste Kastanje champignons'],
    ['bieten', 'Bio+ Biologische rode bieten gekookt'],
    ['tomatenblokjes', 'Bio+ Biologische tomatenstukjes'],
    ['kidneybonen', 'AH Terra Biologisch kidneybonen'],
    ['spaghetti', 'Bio+ Spaghetti volkoren'],
    ['penne', 'AH Biologisch Macaroni volkoren'],
    ['rijst', 'BIO+ Zilvervlies rijst'],
    ['eieren', 'AH Biologisch Eieren S M L'],
    ['feta', 'Melkan Zachte witte kaas 45+'],
    ['yoghurt', 'Bio+ Biologische magere yoghurt'],
    ['rundergehakt', 'AH Biologisch Mager rundergehakt'],
    ['kipdijfilet', 'AH Scharrel kipdijfilet'],
    ['tonijn', 'Statesman Tonijnstukken in water'],
    ['makreel', 'Statesman Makreelfilets in zonnebloemolie'],
    ['witvis', 'Vis Marine Koolvisfilet 4 stuks'],
  ];
  for (const [id, name] of yes) it(`${name} is ${id}`, () => expect(hit(id, name)).toBe(true));

  const no: [string, string][] = [
    ['ui', 'Jumbo Gesnipperde Uien 150 g'],
    ['ui', 'AH Rode uien'],
    ['ui', 'Verstegen Uienpoeder'],
    ['winterpeen', 'Olvarit Wortel 4+ maanden'],
    ['paprika', "Lay's Paprika chips"],
    ['paprika', 'Verstegen Paprikapoeder'],
    ['aardappelen', 'AH Zoete aardappelen'],
    ['aardappelen', 'AH Krieltjes'],
    ['bieten', 'PLUS Rode bieten schijven'],
    ['tomatenblokjes', 'AH Tomatenblokjes met basilicum'],
    ['linzen', 'Bonbebe Bio M1512 zoete aardappel linzen stamppot'],
    ['linzen', 'AH Terra Biologisch rode linzen'],
    ['spaghetti', "Grand' Italia Spaghetti half volkoren"],
    ['spaghetti', 'AH Spaghetti'],
    ['rijst', 'Lassie Zilvervliesrijst kookbuiltjes'],
    ['feta', 'AH Feta blokjes in olie'],
    ['yoghurt', 'Campina Magere yoghurt aardbei'],
    ['rundergehakt', 'AH Half om half gehakt'],
    ['kipdijfilet', 'AH Scharrel kipdijfiletreepjes shoarma'],
    ['kipdijfilet', 'AH Oven scharrel kippendijen coq au vin'],
    ['tonijn', 'Whiskas Tonijn in gelei'],
    ['tonijn', 'John West Tonijnsalade mexicaans'],
    ['makreel', 'Minerva Makreel Pate 75 g'],
    ['makreel', 'AH Gerookte makreel'],
    ['witvis', 'Iglo Vissticks kabeljauw gepaneerd'],
  ];
  for (const [id, name] of no) it(`${name} is geen ${id}`, () => expect(hit(id, name)).toBe(false));
});

describe('verpakkingen kiezen', () => {
  const p = (name: string, price: number, size: string): RawProduct => ({ name, link: name, price, size });

  it('rekent stuks om naar gram en houdt blikken per stuk', () => {
    const paprika = findCandidates(INGREDIENT_BY_ID.paprika, [p('AH Paprika rood', 0.79, 'per stuk'), p('AH Paprika mix', 1.99, '3 stuks')], false);
    expect(paprika.map((c) => c[3])).toEqual([160, 480]);
    const bonen = findCandidates(INGREDIENT_BY_ID.kidneybonen, [p('Kidneybonen', 0.49, '400 g'), p('Kidneybonen 3-pack', 1.4, '3 x 400 g'), p('Kidneybonen gedroogd', 1.99, '500 g')], false);
    expect(bonen.map((c) => c[3])).toEqual([1, 3]);
  });

  it('gaat bij los verkochte groente zonder maat uit van één stuk', () => {
    const found = findCandidates(INGREDIENT_BY_ID.komkommer, [p('Jumbo Komkommer', 0.79, '')], true);
    expect(found).toEqual([['Jumbo Komkommer', 'Jumbo Komkommer', 0.79, 1, 0]]);
  });

  it('gooit ongeloofwaardige prijzen en potmaten weg', () => {
    expect(findCandidates(INGREDIENT_BY_ID.ui, [p('AH Uien', 49, '1 kg')], false)).toEqual([]);
    expect(findCandidates(INGREDIENT_BY_ID.sperziebonen, [p('AH Gebroken sperziebonen', 0.79, '340 g')], false)).toEqual([]);
  });

  it('bewaart per soort de voordeligste verpakkingen', () => {
    const cands = findCandidates(INGREDIENT_BY_ID.ui, [
      p('AH Gele uien', 1.45, '1,5 kg'), p('AH Gele uien', 0.99, '1 kg'), p('Dure uien', 1.99, '1 kg'),
      p('AH Biologisch Gele uien', 1.19, '500 g'),
    ], false);
    expect(shortlist(INGREDIENT_BY_ID.ui, cands).map((c) => [c[2], c[4]])).toEqual([[1.19, 1], [1.45, 0], [0.99, 0]]);
  });

  it('kiest volkoren als de winkel dat heeft, ook als het alleen biologisch is', () => {
    const cands = findCandidates(INGREDIENT_BY_ID.couscous, [p('AH Couscous', 1.29, '400 g'), p('AH Biologisch Volkoren couscous', 1.39, '400 g')], false);
    expect(shortlist(INGREDIENT_BY_ID.couscous, cands).map((c) => c[0])).toEqual(['AH Biologisch Volkoren couscous']);
  });
});
