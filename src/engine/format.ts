import type { Ingredient } from '../data/ingredients';

/** € 3,45 */
export function euro(amount: number): string {
  return `€\u00a0${amount.toFixed(2).replace('.', ',')}`;
}

const dutch = (n: number, digits = 1): string => {
  const fixed = n.toFixed(digits).replace('.', ',');
  return fixed.replace(/,0+$/, '');
};

/** 1½, ¾, 2 of 2,3 */
export function countLabel(n: number): string {
  const whole = Math.floor(n + 1e-6);
  const rest = n - whole;
  const fraction = Math.abs(rest - 0.5) < 0.01 ? '½' : Math.abs(rest - 0.25) < 0.01 ? '¼' : Math.abs(rest - 0.75) < 0.01 ? '¾' : '';
  if (fraction) return whole > 0 ? `${whole}${fraction}` : fraction;
  return dutch(n);
}

/** 150 g, 1,2 kg, 200 ml, 1,5 l. Met een harde spatie, zodat getal en eenheid op één regel blijven. */
export function measure(amount: number, unit: 'g' | 'ml'): string {
  if (amount >= 1000) return `${dutch(amount / 1000, 2).replace(/(,\d)0$/, '$1')}\u00a0${unit === 'g' ? 'kg' : 'l'}`;
  return `${Math.round(amount / 5) * 5 || Math.round(amount)}\u00a0${unit}`;
}

/** Een hoeveelheid zoals je hem in een recept leest: "2 uien (200 g)", "1 blik kikkererwten". */
export function amountLabel(ing: Ingredient, amount: number): string {
  if (ing.unit === 'st') {
    const words = ing.count ?? { one: ing.name, many: ing.name };
    const rounded = Math.round(amount * 4) / 4;
    return `${countLabel(rounded)} ${rounded > 1.5 ? words.many : words.one}`;
  }
  const piece = ing.show ?? ing.piece;
  if (piece) {
    const exact = amount / piece.g;
    const rounded = Math.round(exact * 2) / 2;
    if (rounded >= 0.5 && Math.abs(exact - rounded) / exact < 0.13) {
      const text = `${countLabel(rounded)} ${rounded > 1.5 ? piece.many : piece.one}`;
      return ing.show ? text : `${text} (${measure(amount, 'g')})`;
    }
  }
  return `${measure(amount, ing.unit)} ${ing.name}`;
}

/** 5 → "5 avonden", 1 → "1 avond" */
export function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

/** 2026-12-17 → "17 december" */
export function dayLabel(isoDate: string): string {
  const months = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
  const [, m, d] = isoDate.split('-').map(Number);
  return m && d ? `${d} ${months[m - 1]}` : isoDate;
}

/** "12 december", en als dat langer geleden is ook hoe lang: "12 december (5 dagen oud)". */
export function priceDay(isoDate: string, today: Date = new Date()): string {
  const age = ageLabel(isoDate, today);
  return age ? `${dayLabel(isoDate)} (${age})` : dayLabel(isoDate);
}

/** Hoe oud prijzen van die dag zijn: "5 dagen oud". Leeg als ze van vandaag of gisteren zijn. */
export function ageLabel(isoDate: string, today: Date = new Date()): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return '';
  const days = Math.round((Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) - Date.UTC(y, m - 1, d)) / 86_400_000);
  return days >= 2 ? `${days} dagen oud` : '';
}
