import { describe, expect, it } from 'vitest';
import { parseSize, resolveSize } from '../src/engine/size';

describe('parseSize', () => {
  const cases: [string, ReturnType<typeof parseSize>][] = [
    ['500 g', { g: 500, mult: 1 }],
    ['1 kg', { g: 1000, mult: 1 }],
    ['1,5 kg', { g: 1500, mult: 1 }],
    ['ca. 390 g', { g: 390, mult: 1 }],
    ['2 x 125 g', { g: 250, mult: 2 }],
    ['6 x 1 L', { ml: 6000, mult: 6 }],
    ['Per 350 g', { g: 350, mult: 1 }],
    ['Per 1000 ml', { ml: 1000, mult: 1 }],
    ['Per 1 st', { st: 1, mult: 1 }],
    ['per stuk', { st: 1, mult: 1 }],
    ['los per 500 g', { g: 500, mult: 1 }],
    ['per 100 gram', { g: 100, mult: 1 }],
    ['per kilo', { g: 1000, mult: 1 }],
    ['75 cl', { ml: 750, mult: 1 }],
    ['0,5 l', { ml: 500, mult: 1 }],
    ['6 stuks', { st: 6, mult: 1 }],
    ['10 st', { st: 10, mult: 1 }],
    ['per bos', { st: 1, mult: 1 }],
    ['3 stuks 450 g', { st: 3, g: 450, mult: 1 }],
    ['360 milliliter', { ml: 360, mult: 1 }],
    ['500 Gram', { g: 500, mult: 1 }],
    ['7.2 liter', { ml: 7200, mult: 1 }],
    ['10 Stuks', { st: 10, mult: 1 }],
    ['4 pers | 40 min', null],
    ['', null],
  ];
  for (const [text, want] of cases) {
    it(`leest "${text}"`, () => expect(parseSize(text)).toEqual(want));
  }

  it('haalt de maat uit een productnaam', () => {
    expect(parseSize('Jumbo Biologische Wortelen 750g')).toEqual({ g: 750, mult: 1 });
    expect(parseSize('Jumbo Halfvolle Melk 6 x 1L')).toEqual({ ml: 6000, mult: 6 });
    expect(parseSize('1 de Beste Kaas 48+ geraspt 200 gram')).toEqual({ g: 200, mult: 1 });
    expect(parseSize('Jumbo Scharreleieren M 10 Stuks')).toEqual({ st: 10, mult: 1 });
  });

  it('ziet percentages en plusjes niet als maat', () => {
    expect(parseSize('Pindakaas 100% pinda')).toBeNull();
    expect(parseSize('Jonge kaas 48+')).toBeNull();
    expect(parseSize('Maaltijd voor 2 gangen')).toBeNull();
  });
});

describe('resolveSize', () => {
  it('neemt bij Jumbo de naam als bron en vult aan uit de maattekst', () => {
    expect(resolveSize('Jumbo Kikkererwten 400g', '215 g', true)).toEqual({ g: 400, mult: 1 });
    expect(resolveSize('Jumbo Komkommer', 'per stuk', true)).toEqual({ st: 1, mult: 1 });
  });
  it('neemt elders de maattekst als bron en vult aan uit de naam', () => {
    expect(resolveSize('AH Biologisch Winterpeen', '750 g', false)).toEqual({ g: 750, mult: 1 });
    expect(resolveSize('Spar Uien 1 kg', '', false)).toEqual({ g: 1000, mult: 1 });
    expect(resolveSize('Eieren 6 stuks', '330 g', false)).toEqual({ g: 330, st: 6, mult: 1 });
  });
});
