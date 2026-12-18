import { describe, expect, it } from 'vitest';
import { RECIPES, RECIPE_BY_ID } from '../src/data/recipes';
import { drawn, lookOf } from '../src/engine/look';

const look = (id: string) => lookOf(RECIPE_BY_ID[id]);

describe('hoe een gerecht eruitziet op het bord', () => {
  it('maakt van pompoensoep een oranje soep met yoghurt en pitten', () => {
    expect(look('pompoensoep')).toEqual({ dish: 'soep', sauce: 'oranje', grain: null, bits: [], tops: [], dollop: true, seeds: true });
  });

  it('geeft een curry met tomaat en kokos een oranje saus, met rijst ernaast', () => {
    const curry = look('kikkererwtencurry');
    expect(curry.sauce).toBe('oranje');
    expect(curry.grain).toBe('rijst');
    expect(curry.bits).toEqual([{ tone: 'donkergroen', form: 'blad' }, { tone: 'beige', form: 'bol' }]);
    expect(curry.tops).toEqual([]);
  });

  it('kleurt een saus met kerrie oranje, ook zonder kokos', () => {
    expect(look('dahl').sauce).toBe('oranje');
    expect(look('bloemkoolcurry').sauce).toBe('oranje');
  });

  it('houdt tomatensaus zonder kerrie rood', () => {
    expect(look('linzenbolognese').sauce).toBe('rood');
    expect(look('minestrone').sauce).toBe('rood');
  });

  it('laat weg wat dezelfde kleur heeft als de saus, want dat zie je niet', () => {
    // Rode paprika in rode saus: op het bord zie je de witte bonen en de eieren.
    const pan = look('shakshuka');
    expect(pan.sauce).toBe('rood');
    expect(pan.bits).toEqual([{ tone: 'creme', form: 'bol' }]);
    expect(pan.tops).toEqual(['ei']);
    expect(pan.dollop).toBe(true);
  });

  it('maakt van stamppot een puree met de groente erdoor', () => {
    const kool = look('boerenkoolstamppot');
    expect(kool.sauce).toBe('creme');
    expect(kool.grain).toBeNull();
    expect(kool.bits).toEqual([{ tone: 'donkergroen', form: 'blad' }, { tone: 'beige', form: 'boog' }]);
  });

  it('kleurt bietenstamppot roze, met een ei erop', () => {
    expect(look('bietenstamppot')).toEqual({ dish: 'stamppot', sauce: 'roze', grain: null, bits: [], tops: ['ei'], dollop: false, seeds: true });
  });

  it('legt bij stamppot de krokant gebakken bonen erbovenop', () => {
    // Witte bonen hebben de kleur van de puree. Bak je ze met paprikapoeder, dan liggen ze er oranje bovenop.
    const zuurkool = look('zuurkoolstamppot');
    expect(zuurkool.sauce).toBe('creme');
    expect(zuurkool.bits).toEqual([{ tone: 'geel', form: 'sliert' }]);
    expect(zuurkool.tops).toEqual(['bonen']);
    // Roer je de bonen door de stamppot, dan zie je ze niet los.
    expect(look('boerenkoolstamppot').tops).toEqual([]);
    // In een curry zitten de peulvruchten gewoon in de saus.
    expect(look('kikkererwtencurry').tops).toEqual([]);
  });

  it('legt op een salade wat erin zit, het meeste eerst, met ei en kaas erbij', () => {
    const salade = look('linzensalade');
    expect(salade.sauce).toBeNull();
    expect(salade.bits).toEqual([{ tone: 'paars', form: 'schijf' }, { tone: 'lichtgroen', form: 'schijf' }, { tone: 'bruin', form: 'bol' }]);
    expect(salade.tops).toEqual(['ei', 'kaas']);
  });

  it('bakt een frittata en een pannenkoek als een gele schijf', () => {
    expect(look('frittata').sauce).toBe('geel');
    expect(look('frittata').tops).toEqual(['kaas']);
    expect(look('koolpannenkoek').sauce).toBe('geel');
    expect(look('koolpannenkoek').tops).toEqual([]);
  });

  it('geeft pindasaus een bruine saus', () => {
    expect(look('gado-gado').sauce).toBe('bruin');
    expect(look('tofu-pindasaus').sauce).toBe('bruin');
    expect(look('tofu-pindasaus').tops).toEqual(['tofu']);
  });

  it('legt vis en vlees bovenop', () => {
    expect(look('zalm-traybake').tops).toEqual(['zalm']);
    expect(look('zalm-traybake').bits).toEqual([{ tone: 'groen', form: 'roos' }, { tone: 'creme', form: 'blok' }]);
    expect(look('penne-tonijn').tops).toEqual(['vis']);
    expect(look('spaghetti-bolognese').tops).toEqual(['gehakt']);
    expect(look('kip-bakplaat').tops).toEqual(['kip']);
  });

  it('laat het graan zien dat op je bord ligt', () => {
    expect(look('penne-broccoli').grain).toBe('pasta');
    expect(look('kikkererwtencurry').grain).toBe('rijst');
    expect(look('couscoussalade').grain).toBe('korrel');
    expect(look('kikkererwtenpan').grain).toBe('korrel');
    expect(look('preisoep').grain).toBeNull();
  });

  it('tekent geen graan dat je er los bij eet', () => {
    // In nasi bak je de rijst mee, bij de andere wokgerechten staat de rijst ernaast.
    expect(look('nasi').grain).toBe('rijst');
    expect(look('tofu-pindasaus').grain).toBeNull();
    expect(look('spitskool-gehakt').grain).toBeNull();
    // Op de bakplaat ligt alleen de groente. Pasta uit de oven zit wel in de schaal.
    expect(look('bulgur-pompoen').grain).toBeNull();
    expect(look('bloemkool-oven').grain).toBeNull();
    expect(look('pasta-aubergine').grain).toBe('pasta');
    // In soep zie je de pasta niet liggen.
    expect(look('minestrone').grain).toBeNull();
  });

  it('kleurt een soep zonder tomaat naar de groente waar het meeste van in zit', () => {
    expect(look('preisoep').sauce).toBe('lichtgroen');
  });
});

describe('elk recept heeft een eigen bord', () => {
  for (const recipe of RECIPES) {
    it(recipe.title, () => {
      const plate = lookOf(recipe);
      expect(plate.dish).toBe(recipe.dish);
      expect(plate.bits.length).toBeLessThanOrEqual(3);
      // Er moet iets te tekenen zijn.
      expect(plate.sauce !== null || plate.bits.length > 0 || plate.tops.length > 0).toBe(true);
      // Vis en vlees zie je liggen, en in een vegetarisch gerecht ligt het er niet.
      const flesh = plate.tops.filter((top) => ['zalm', 'vis', 'kip', 'gehakt'].includes(top));
      if (recipe.diet === 'vis') expect(['zalm', 'vis']).toContain(plate.tops[0]);
      if (recipe.diet === 'vlees') expect(['kip', 'gehakt']).toContain(plate.tops[0]);
      if (recipe.diet === 'vega') expect(flesh).toEqual([]);
      // Geen twee keer hetzelfde stukje.
      expect(new Set(plate.bits.map((bit) => `${bit.tone} ${bit.form}`)).size).toBe(plate.bits.length);
    });
  }

  it('weet van elk ingrediënt in de recepten hoe het eruitziet', () => {
    const unknown = new Set<string>();
    for (const recipe of RECIPES) for (const [id] of recipe.ingredients) if (!drawn(id)) unknown.add(id);
    expect([...unknown]).toEqual([]);
  });

  it('tekent genoeg verschillende borden', () => {
    const plates = new Set(RECIPES.map((recipe) => JSON.stringify(lookOf(recipe))));
    expect(plates.size).toBeGreaterThanOrEqual(40);
  });
});
