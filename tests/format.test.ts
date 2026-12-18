import { describe, expect, it } from 'vitest';
import { INGREDIENT_BY_ID, PANTRY_BY_ID } from '../src/data/ingredients';
import { RECIPES } from '../src/data/recipes';
import { ageLabel, amountLabel, countLabel, dayLabel, euro, list, measure, organicLabel, pantryLabel, plural, priceDay, roughEuro, spoons, stepText, titleParts } from '../src/engine/format';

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

describe('lepels, blokjes en snufjes uit de voorraadkast', () => {
  const item = (id: string) => PANTRY_BY_ID[id];

  it('schrijft drie theelepels of meer als eetlepels', () => {
    expect(spoons(3)).toBe(nb('1~el'));
    expect(spoons(6)).toBe(nb('2~el'));
    expect(spoons(4.5)).toBe(nb('1½~el'));
    expect(spoons(22.5)).toBe(nb('7½~el'));
  });

  it('schrijft minder als theelepels, per halve en onder de één per kwart', () => {
    expect(spoons(2)).toBe(nb('2~tl'));
    expect(spoons(1.5)).toBe(nb('1½~tl'));
    expect(spoons(1)).toBe(nb('1~tl'));
    expect(spoons(0.75)).toBe(nb('¾~tl'));
    expect(spoons(0.5)).toBe(nb('½~tl'));
    expect(spoons(0.25)).toBe(nb('¼~tl'));
  });

  it('rondt af op een maat die je kunt afmeten', () => {
    expect(spoons(2.8)).toBe(nb('1~el'));
    expect(spoons(5)).toBe(nb('1½~el'));
    expect(spoons(1.2)).toBe(nb('1~tl'));
    expect(spoons(0.375)).toBe(nb('½~tl'));
  });

  it('zet de maat voor de naam', () => {
    expect(pantryLabel(item('olie'), 6)).toBe(nb('2~el olie'));
    expect(pantryLabel(item('komijn'), 1)).toBe(nb('1~tl komijn'));
    expect(pantryLabel(item('italiaans'), 2)).toBe(nb('2~tl Italiaanse kruiden'));
  });

  it('noemt heel weinig een snufje', () => {
    expect(pantryLabel(item('nootmuskaat'), 0.125)).toBe('snufje nootmuskaat');
    expect(pantryLabel(item('nootmuskaat'), 0.25)).toBe(nb('¼~tl nootmuskaat'));
  });

  it('telt bouillonblokjes per half blokje', () => {
    expect(pantryLabel(item('bouillon'), 0.5)).toBe('½ groentebouillonblokje');
    expect(pantryLabel(item('bouillon'), 1)).toBe('1 groentebouillonblokje');
    expect(pantryLabel(item('bouillon'), 2)).toBe('2 groentebouillonblokjes');
    expect(pantryLabel(item('bouillon'), 0.25)).toBe('½ groentebouillonblokje');
  });

  it('weegt meel en laat zout en peper aan jou', () => {
    expect(pantryLabel(item('meel'), 150)).toBe(nb('150~g volkorenmeel'));
    expect(pantryLabel(item('zout'), 1)).toBe('zout');
    expect(pantryLabel(item('peper'), 4)).toBe('peper');
  });
});

describe('het water in een stap', () => {
  it('rekent mee met het aantal personen', () => {
    expect(stepText('Voeg {350 ml} water toe.', 2)).toBe(nb('Voeg 350~ml water toe.'));
    expect(stepText('Voeg {350 ml} water toe.', 4)).toBe(nb('Voeg 700~ml water toe.'));
    expect(stepText('Voeg {180 ml} water toe.', 1)).toBe(nb('Voeg 90~ml water toe.'));
  });
  it('schrijft vanaf een liter het woord liter, op een tiende afgerond, ook met twee hoeveelheden in één stap', () => {
    expect(stepText('Doe er {900 ml} water bij en later nog {100 ml}.', 3)).toBe(nb('Doe er 1,4~liter water bij en later nog 150~ml.'));
    expect(stepText('Voeg {500 ml} water toe.', 4)).toBe(nb('Voeg 1~liter water toe.'));
    expect(stepText('Voeg {750 ml} water toe.', 7)).toBe(nb('Voeg 2,6~liter water toe.'));
  });
  it('laat een stap zonder water zoals hij is', () => {
    expect(stepText('Roer goed door.', 5)).toBe('Roer goed door.');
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

describe('een recepttitel in twee regels', () => {
  it('knipt voor het woord met', () => {
    expect(titleParts('Shakshuka met witte bonen en platbrood uit de pan')).toEqual(['Shakshuka', 'met witte bonen en platbrood uit de pan']);
    expect(titleParts('Kip uit de oven met honing-mosterd en wortel')).toEqual(['Kip uit de oven', 'met honing-mosterd en wortel']);
  });
  it('knipt na een dubbele punt', () => {
    expect(titleParts('Mujadara: rijst met linzen en diepbruine ui')).toEqual(['Mujadara:', 'rijst met linzen en diepbruine ui']);
  });
  it('knipt voor het woord op als er geen met in staat', () => {
    expect(titleParts('Geroosterde wortel op witte-bonencrème')).toEqual(['Geroosterde wortel', 'op witte-bonencrème']);
  });
  it('laat een titel zonder knip heel', () => {
    expect(titleParts('Pompoensoep')).toEqual(['Pompoensoep', '']);
  });
  it('geeft van elk recept twee delen die samen weer de titel zijn, met een korte eerste regel', () => {
    for (const recipe of RECIPES) {
      const [main, rest] = titleParts(recipe.title);
      expect(rest ? `${main} ${rest}` : main).toBe(recipe.title);
      expect(main.length, recipe.title).toBeLessThanOrEqual(30);
      expect(rest.length, recipe.title).toBeGreaterThan(0);
    }
  });
});
