import { describe, expect, it } from 'vitest';
import { INGREDIENT_BY_ID } from '../src/data/ingredients';
import { ageLabel, amountLabel, countLabel, dayLabel, euro, list, measure, organicLabel, plural, priceDay, roughEuro } from '../src/engine/format';

const ing = (id: string) => INGREDIENT_BY_ID[id];
// Een harde spatie houdt getal en eenheid bij elkaar aan het eind van een regel.
const nb = (text: string): string => text.replace(/~/g, '\u00a0');

describe('bedragen en hoeveelheden opschrijven', () => {
  it('schrijft euro\'s met een komma', () => {
    expect(euro(3.4)).toBe(nb('€~3,40'));
    expect(euro(34.9)).toBe(nb('€~34,90'));
    expect(euro(0)).toBe(nb('€~0,00'));
  });

  it('schrijft een bedrag bij benadering in hele euro\'s', () => {
    expect(roughEuro(5.85)).toBe(nb('€~6'));
    expect(roughEuro(9.45)).toBe(nb('€~9'));
    expect(roughEuro(12)).toBe(nb('€~12'));
  });

  it('schrijft halven en kwarten als breuk', () => {
    expect(countLabel(0.5)).toBe('½');
    expect(countLabel(1.5)).toBe('1½');
    expect(countLabel(2)).toBe('2');
    expect(countLabel(2.75)).toBe('2¾');
    expect(countLabel(1.3)).toBe('1,3');
  });

  it('rondt gewichten af en stapt bij een kilo over op kilo\'s', () => {
    expect(measure(148, 'g')).toBe(nb('150~g'));
    expect(measure(12, 'g')).toBe(nb('10~g'));
    expect(measure(1100, 'g')).toBe(nb('1,1~kg'));
    expect(measure(2000, 'g')).toBe(nb('2~kg'));
    expect(measure(200, 'ml')).toBe(nb('200~ml'));
    expect(measure(1500, 'ml')).toBe(nb('1,5~l'));
  });

  it('noemt groente bij stuks als dat ongeveer uitkomt, met het gewicht erbij', () => {
    expect(amountLabel(ing('ui'), 100)).toBe(nb('1 ui (100~g)'));
    expect(amountLabel(ing('ui'), 500)).toBe(nb('5 uien (500~g)'));
    expect(amountLabel(ing('courgette'), 300)).toBe(nb('1 courgette (300~g)'));
  });

  it('noemt het gewicht als het geen mooi aantal stuks is', () => {
    expect(amountLabel(ing('rundergehakt'), 300)).toBe(nb('300~g rundergehakt'));
    expect(amountLabel(ing('aardappelen'), 1100)).toBe(nb('1,1~kg aardappelen'));
    expect(amountLabel(ing('kokosmelk'), 200)).toBe(nb('200~ml kokosmelk'));
  });

  it('telt blikken, eieren en teentjes', () => {
    expect(amountLabel(ing('tomatenblokjes'), 800)).toBe('2 blikken tomatenblokjes');
    expect(amountLabel(ing('tomatenblokjes'), 400)).toBe('1 blik tomatenblokjes');
    expect(amountLabel(ing('eieren'), 4)).toBe('4 eieren');
    expect(amountLabel(ing('eieren'), 1)).toBe('1 ei');
    expect(amountLabel(ing('knoflook'), 80)).toBe('16 teentjes knoflook');
    expect(amountLabel(ing('knoflook'), 5)).toBe('1 teentje knoflook');
  });

  it('kiest enkelvoud of meervoud en schrijft een datum uit', () => {
    expect(plural(1, 'avond', 'avonden')).toBe('1 avond');
    expect(plural(5, 'avond', 'avonden')).toBe('5 avonden');
    expect(dayLabel('2026-12-17')).toBe('17 december');
    expect(dayLabel('2027-01-03')).toBe('3 januari');
  });
});

describe('hoeveel van de bon biologisch is', () => {
  it('zegt het kort als alles biologisch is', () => {
    expect(organicLabel({ bioLines: 14, lineCount: 14 })).toBe('alles biologisch');
  });
  it('telt eerlijk als dat niet zo is', () => {
    expect(organicLabel({ bioLines: 13, lineCount: 14 })).toBe('13 van 14 biologisch');
    expect(organicLabel({ bioLines: 0, lineCount: 14 })).toBe('0 van 14 biologisch');
  });
});

describe('een rijtje opsommen', () => {
  it('zet "en" voor het laatste', () => {
    expect(list(['Albert Heijn'])).toBe('Albert Heijn');
    expect(list(['Albert Heijn', 'Jumbo'])).toBe('Albert Heijn en Jumbo');
    expect(list(['Albert Heijn', 'Jumbo', 'PLUS'])).toBe('Albert Heijn, Jumbo en PLUS');
    expect(list([])).toBe('');
  });
});

describe('hoe oud de prijzen zijn', () => {
  const on = (day: string): Date => new Date(`${day}T12:00:00`);
  it('zegt niets als de prijzen van vandaag of gisteren zijn', () => {
    expect(ageLabel('2026-12-17', on('2026-12-17'))).toBe('');
    expect(ageLabel('2026-12-16', on('2026-12-17'))).toBe('');
  });
  it('zegt hoeveel dagen oud ze zijn als het langer geleden is', () => {
    expect(ageLabel('2026-12-12', on('2026-12-17'))).toBe('5 dagen oud');
    expect(ageLabel('2026-11-30', on('2026-12-17'))).toBe('17 dagen oud');
  });
  it('telt goed over de jaarwisseling en bij een late avond', () => {
    expect(ageLabel('2026-12-30', new Date('2027-01-02T23:59:00'))).toBe('3 dagen oud');
  });
  it('zet de leeftijd achter de dag, maar alleen als die ertoe doet', () => {
    expect(priceDay('2026-12-12', on('2026-12-17'))).toBe('12 december (5 dagen oud)');
    expect(priceDay('2026-12-17', on('2026-12-17'))).toBe('17 december');
  });
  it('zegt niets bij een datum die het niet begrijpt of die in de toekomst ligt', () => {
    expect(ageLabel('onzin', on('2026-12-17'))).toBe('');
    expect(ageLabel('2026-12-20', on('2026-12-17'))).toBe('');
  });
});
