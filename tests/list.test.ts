import { describe, expect, it } from 'vitest';
import { basketProducts, listText } from '../src/engine/list';
import { basketFor, type PriceData } from '../src/engine/price';
import frozen from './fixtures/prices.json';

const prices = frozen as unknown as PriceData;
const week = ['linzenbolognese', 'dahl'];
const plain = basketFor('ah', week, 2, true, prices);
const more = basketFor('ah', week, 2, true, prices, undefined, ['olie', 'kerrie']);

describe('wat er in je mandje gaat', () => {
  it('is zonder voorraadkast precies de box', () => {
    expect(basketProducts(plain)).toEqual(plain.lines.map((line) => ({ link: line.product!.link, packs: line.packs })));
  });

  it('neemt mee wat je uit de voorraadkast aantikt', () => {
    const products = basketProducts(more);
    expect(products.length).toBe(plain.lines.length + 2);
    expect(products.slice(-2)).toEqual(more.extras.map((line) => ({ link: line.product!.link, packs: line.packs })));
  });

  it('slaat over wat de winkel niet verkoopt', () => {
    const gap = { ...plain, lines: [{ ...plain.lines[0], product: null }, ...plain.lines.slice(1)] };
    expect(basketProducts(gap).length).toBe(plain.lines.length - 1);
  });
});

describe('de boodschappenlijst als tekst', () => {
  const text = listText(more, 'winkel', 'Albert Heijn', '12 december');
  const rows = text.split('\n');

  it('begint met de winkel en de dag van de prijzen', () => {
    expect(rows[0]).toBe('Boodschappenlijst Albert Heijn, prijzen van 12 december');
  });

  it('zet de producten per afdeling onder elkaar, met waar het voor is', () => {
    const first = plain.lines.find((line) => line.ing.aisle === 'groente')!;
    expect(rows[2]).toBe('Groente en fruit');
    expect(rows[3]).toMatch(new RegExp(`^- ${first.packs}x .+ \\(voor .+\\)$`));
  });

  it('zet wat je uit de voorraadkast erbij koopt in een eigen groep', () => {
    const at = rows.indexOf('Voorraadkast');
    expect(at).toBeGreaterThan(0);
    expect(rows.slice(at + 1, at + 3)).toEqual(more.extras.map((line) => `- ${line.packs}x ${line.product!.name}`));
  });

  it('telt de box en de voorraadkast samen op', () => {
    const total = more.sum.toFixed(2).replace('.', ',');
    expect(more.sum).toBeGreaterThan(more.total);
    expect(rows[rows.length - 1]).toBe(`Samen ongeveer € ${total}`);
  });

  it('heeft zonder voorraadkast geen lege groep', () => {
    expect(listText(plain, 'winkel', 'Albert Heijn', '12 december')).not.toContain('Voorraadkast');
  });

  it('gebruikt gewone spaties, zodat je de tekst overal kunt plakken', () => {
    expect(text).not.toContain('\u00a0');
  });

  it('noemt in de lijst zonder merken alleen wat je nodig hebt', () => {
    const loose = listText(more, 'los', 'Albert Heijn', '12 december').split('\n');
    expect(loose[0]).toBe('Boodschappenlijst');
    expect(loose.some((row) => /^- \d+ g rode linzen$/.test(row))).toBe(true);
    expect(loose.slice(loose.indexOf('Voorraadkast') + 1)).toEqual(['- olie', '- kerriepoeder']);
    expect(loose.join('\n')).not.toContain('€');
  });
});
