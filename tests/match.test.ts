import { describe, expect, it } from 'vitest';
import { INGREDIENT_BY_ID, PANTRY_BY_ID } from '../src/data/ingredients';
import { findCandidates, matches, shortlist, type RawProduct } from '../src/engine/match';
import { core, isBio, norm } from '../src/engine/text';

const hit = (id: string, name: string): boolean => matches(INGREDIENT_BY_ID[id] ?? PANTRY_BY_ID[id], norm(name));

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
    ['pasta', 'Bio+ Spaghetti volkoren'],
    ['pasta', 'AH Biologisch Macaroni volkoren'],
    ['pasta', "Jumbo's Biologisch Volkoren Penne Rigate 500 g"],
    ['tomatenblokjes', 'BIO+ Tomaten gepeld'],
    ['tomatenblokjes', 'Bio+ Gepelde tomaten'],
    ['champignons', 'Biologisch PLUS Paddenstoelen Champignons wit bio'],
    ['tofu', 'AH Terra Biologische tofu'],
    ['tofu', 'Bio+ Tofu blok'],
    ['zuurkool', 'AH Biologisch Zuurkool naturel'],
    ['zuurkool', 'BIO+ Wijnzuurkool'],
    ['zuurkool', 'Jumbo Biologisch Zuurkool met Kruiden 520 g'],
    ['bruine-bonen', 'AH Terra Biologisch hollandse bruine bonen'],
    ['bruine-bonen', 'Jumbo Biologische Bruine Bonen 400 g'],
    ['zalm', 'AH Biologisch Zalmfilet op huid'],
    ['zalm', 'Jumbo Biologische Zalmfilet met Huid 175 g'],
    ['rijst', 'BIO+ Zilvervlies rijst'],
    ['eieren', 'AH Biologisch Eieren S M L'],
    ['feta', 'Melkan Zachte witte kaas 45+'],
    ['yoghurt', 'Bio+ Biologische magere yoghurt'],
    ['rundergehakt', 'AH Biologisch Mager rundergehakt'],
    ['kipdijfilet', 'AH Scharrel kipdijfilet'],
    ['tonijn', 'Statesman Tonijnstukken in water'],
    ['makreel', 'Statesman Makreelfilets in zonnebloemolie'],
    ['witvis', 'Vis Marine Koolvisfilet 4 stuks'],
    ['aubergine', 'Jumbo Biologisch Aubergine 1 Stuk'],
    ['bulgur', 'AH Biologisch Volkoren bulgur'],
    ['bulgur', 'Lassie Bio Bulgur 275 g'],
    ['mozzarella', 'Galbani Mozzarella Biologisch 125g'],
    ['mozzarella', 'AH Biologisch Italiaanse mozzarella'],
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
    ['linzen', 'Smaakt Linzen pompoensoep biologisch'],
    ['witte-bonen', 'Jumbo Biologisch Witte Bonen in Tomatensaus 360 g'],
    ['pasta', "Grand' Italia Spaghetti half volkoren"],
    ['pasta', 'AH Spaghetti'],
    ['pasta', 'AH Biologisch Volkoren spaghetti bolognese 8m+'],
    ['pasta', 'Mama Deli 12+ mlt volkoren macaroni, tomaat'],
    ['tomatenblokjes', 'Mutti Tomatensaus Pelati Bio 400g'],
    ['tomatenblokjes', 'BIO+ Witte bonen in tomatensaus'],
    ['tomatenblokjes', 'AH Garnalen rauw en gepeld'],
    ['tofu', 'Vivera Tofu gerookt'],
    ['tofu', 'AH Terra Biologische tofureepjes pittig'],
    ['tofu', 'Vivera Zachte tofu'],
    ['tofu', 'AH Terra Tofu burger spinazie'],
    ['zuurkool', 'Smaakt Zuurkool & rode biet bio'],
    ['zuurkool', 'AH Stamppot zuurkool rookworst'],
    ['zuurkool', 'Prima Zuurkool met spek'],
    ['zuurkool', 'Verstegen Mix voor Stamppot Zuurkool 10 g'],
    ['bruine-bonen', 'Unox Stevige bruine bonensoep'],
    ['bruine-bonen', 'BOON Bruine bonen in stoof'],
    ['bruine-bonen', 'Hak Gedroogde bruine bonen'],
    ['zalm', 'AH Warmgerookte zalmfilet'],
    ['zalm', 'PLUS Zalmfilet op huid knoflook'],
    ['zalm', 'Vivera Plantaardige Zalmfilet 2 Stuks 200 g'],
    ['zalm', 'Pets Unlimited Zalmfilet strips'],
    ['zalm', 'AH Zalmfilet à la minute'],
    ['zalm', 'AH Biologisch Gerookte zalm'],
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
    ['aubergine', 'AH Aubergine börek'],
    ['bulgur', 'Olvarit Hutspot met bulgur en linzen 12m+'],
    ['mozzarella', 'AH Biologisch Pizza mozzarella'],
    ['mozzarella', 'Jumbo Mozzarella Mini\'s 210 g'],
  ];
  for (const [id, name] of no) it(`${name} is geen ${id}`, () => expect(hit(id, name)).toBe(false));
});

describe('producten voor de voorraadkast zoeken', () => {
  const yes: [string, string][] = [
    ['olie', 'AH Biologisch Zonnebloemolie'],
    ['olie', 'Carapelli Bio extra vierge olijfolie'],
    ['zout', 'AH Keukenzout met jodium'],
    ['zout', 'JOZO Iodized Salt Fine 1 kg'],
    ['peper', 'AH Zwarte peper gemalen'],
    ['peper', 'Silvo Zwarte peper molen bio'],
    ['bouillon', 'Jumbo Biologisch Groentebouillon 6 Stuks'],
    ['bouillon', 'PLUS Bouillonblokjes groenten'],
    ['kerrie', 'AH Kerrie gemalen'],
    ['kerrie', '1 de Beste Kerriepoeder'],
    ['komijn', 'Jumbo Komijnzaad Gemalen 35 g'],
    ['paprikapoeder', 'BIO+ Paprikapoeder'],
    ['paprikapoeder', 'Verstegen Paprikapoeder Gerookt 35 g'],
    ['kaneel', 'AH Kaneel gemalen'],
    ['kaneel', 'PLUS Kaneelpoeder'],
    ['italiaans', 'PLUS Italiaanse kruiden'],
    ['nootmuskaat', 'Verstegen Nootmuskaat gemalen'],
    ['mosterd', 'AH Mosterd mild'],
    ['mosterd', 'Kühne Franse mosterd'],
    ['azijn', 'AH Biologisch Natuurazijn'],
    ['azijn', 'AH Biologisch Witte wijnazijn'],
    ['sojasaus', 'Fairtrade Original Biologische sojasaus'],
    ['sojasaus', 'Sum en Sam Ketjap asin'],
    ['sambal', 'AH Sambal oelek'],
    ['pindakaas', "Jumbo's 100% Biologische Pindakaas Naturel 350"],
    ['honing', 'AH Biologisch Bloemenhoning vloeibaar'],
    ['tomatenpuree', 'AH Biologisch Tomatenpuree'],
    ['pitten', 'AH Biologisch Zonnebloempitten'],
    ['meel', 'AH Biologisch Tarwemeel'],
    ['meel', 'BIO+ Speltmeel volkoren'],
  ];
  for (const [id, name] of yes) it(`${name} is ${id}`, () => expect(hit(id, name)).toBe(true));

  const no: [string, string][] = [
    ['olie', 'John West Tonijn in olijfolie'],
    ['olie', 'AH Olijfolie knoflook'],
    ['zout', 'AH Biologisch Maiswafels met zeezout'],
    ['zout', 'Jumbo Zeezout Boter 100 g'],
    ['zout', 'JOZO Salt & Pepper Extra Fine 100 g'],
    ['peper', 'Crosta Mollica Bolli crackers zwarte peper'],
    ['bouillon', 'Unox Cup-a-Soup groentebouillon'],
    ['kerrie', 'Unox Good noodles kerrie'],
    ['kerrie', 'Kokki Djawa Boemboe kerrie'],
    ['komijn', 'AH Biologisch Jong belegen komijn 50+ plakken'],
    ['komijn', 'Silvo Komijnzaad djintan'],
    ['paprikapoeder', "Lay's Paprika chips"],
    ['kaneel', 'AH Kaneelbroodje'],
    ['kaneel', 'Gilse Fijne kaneelsuiker'],
    ['italiaans', 'AH Basis tomatensaus Italiaanse kruiden'],
    ['nootmuskaat', 'Verstegen Zakje nootmuskaat heel'],
    ['mosterd', 'Calvé Honing mosterd salade dressing'],
    ['mosterd', 'Jumbo Mosterd Kaviaar'],
    ['azijn', 'AH Schoonmaakazijn'],
    ['azijn', 'Jumbo Kappertjes in azijn'],
    ['sojasaus', 'Conimex Mix voor babi ketjap'],
    ['sojasaus', 'Inproba Ketjap manis'],
    ['sambal', 'AH Smeerkaas sambal 48+'],
    ['sambal', 'Conimex Sambal badjak'],
    ['pindakaas', 'BioToday Pindareep less sugar biologisch'],
    ['honing', 'AH Biologisch Roomboter honing mini stroopwafels'],
    ['honing', 'Calvé Dressing Honing Mosterd 70 ml'],
    ['tomatenpuree', 'Heinz Tomatenpuree knoflook'],
    ['pitten', 'AH Biologisch Knäckebröd zonnebloempitten'],
    ['pitten', 'Lifetime Zonnebloempitten vogelvoer'],
    ['meel', 'Koopmans Mix voor volkoren pannenkoeken'],
    ['meel', 'AH Biologisch Tarwebloem'],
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

  it('telt een klein blik als een half blik en een grote pot als twee', () => {
    const bonen = findCandidates(INGREDIENT_BY_ID['witte-bonen'], [p('Witte bonen klein', 0.89, '200 g'), p('Witte bonen', 0.89, '400 g'), p('Witte bonen pot', 1.59, '800 g')], false);
    expect(bonen.map((c) => [c[0], c[3]])).toEqual([['Witte bonen klein', 0.5], ['Witte bonen', 1], ['Witte bonen pot', 2]]);
    const twee = findCandidates(INGREDIENT_BY_ID.kikkererwten, [p('Kikkererwten 2-pack', 1.5, '2 x 200 g')], false);
    expect(twee.map((c) => c[3])).toEqual([1]);
  });

  it('neemt kleine verpakkingen vlees en vis mee, want twee daarvan zijn ook een maaltijd', () => {
    const kip = findCandidates(INGREDIENT_BY_ID.kipdrumsticks, [p('Biologisch PLUS Kipdrumsticks 2 stuks', 2.13, 'Per 250 gram')], false);
    expect(kip.map((c) => c[3])).toEqual([250]);
    const zalm = findCandidates(INGREDIENT_BY_ID.zalm, [p('Jumbo Wilde Zalmfilet 2 x 125 g', 3.19, '2 x 125 g'), p('AH Biologisch Zalmfilet op huid', 5.53, 'ca. 175 g')], true);
    expect(zalm.map((c) => [c[3], c[4]])).toEqual([[250, 0], [175, 1]]);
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
