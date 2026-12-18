/**
 * Haalt de laatste prijzen op en schrijft src/data/prices.json.
 *
 *   npm run prices                                             prijzen ophalen en wegschrijven
 *   npm run prices -- --local bestand.json --date 2026-12-12   een lokaal bestand gebruiken
 *   npm run prices -- --report ui,prei                         laten zien welke producten gekozen worden
 *   npm run prices -- --report kast                            hetzelfde voor de hele voorraadkast
 */
import { writeFile } from 'node:fs/promises';
import { INGREDIENTS, PANTRY, PRICED } from '../src/data/ingredients';
import { STORES } from '../src/data/stores';
import { findCandidates, shortlist, type Candidate } from '../src/engine/match';
import { loadCheckjebon, type Source } from './sources/checkjebon';

const args = process.argv.slice(2);
const argValue = (flag: string): string | undefined => {
  const i = args.indexOf(flag);
  return i >= 0 ? args[i + 1] ?? '' : undefined;
};

const OUT = new URL('../src/data/prices.json', import.meta.url);
/** Deze winkels moeten bijna alles hebben, anders is de bron stuk en houden we de oude prijzen. */
const REQUIRED = ['ah', 'jumbo', 'plus'];
const MIN_COVERAGE = 0.85;

// Hier kan later per winkel een officiële API bij, die dezelfde vorm teruggeeft.
async function loadSource(): Promise<Source> {
  const path = argValue('--local');
  if (!path) return loadCheckjebon();
  const date = argValue('--date') ?? '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('Zeg met --date jjjj-mm-dd van welke dag de prijzen in dit bestand zijn.');
  return loadCheckjebon({ path, date });
}

const { stores: sources, date } = await loadSource();
const report = argValue('--report');
const reportIds = report === undefined ? null : report === '' || report === 'all' ? PRICED.map((i) => i.id) : report === 'kast' ? PANTRY.map((i) => i.id) : report.split(',');

const stores: Record<string, { url: string; items: Record<string, Candidate[]> }> = {};
for (const meta of STORES) {
  const src = sources.find((s) => s.id === meta.id);
  if (!src || src.products.length < 1000) {
    console.warn(`Geen bruikbare prijzen voor ${meta.name}, die slaan we over.`);
    continue;
  }
  const items: Record<string, Candidate[]> = {};
  for (const ing of PRICED) {
    const list = shortlist(ing, findCandidates(ing, src.products, meta.nameFirst));
    if (list.length) items[ing.id] = list;
  }
  stores[meta.id] = { url: src.urlPrefix, items };
}

if (reportIds) {
  for (const id of reportIds) {
    const ing = PRICED.find((i) => i.id === id);
    if (!ing) continue;
    console.log(`\n# ${id}`);
    for (const [storeId, store] of Object.entries(stores)) {
      const list = store.items[id] ?? [];
      if (!list.length) console.log(`  ${storeId.padEnd(9)} --`);
      for (const c of list) {
        const perUnit = (c[2] / c[3]) * (ing.unit === 'st' ? 1 : 1000);
        console.log(`  ${storeId.padEnd(9)} ${c[4] ? 'B' : '.'} ${c[2].toFixed(2).padStart(5)} ${String(c[3]).padStart(5)}${ing.unit.padEnd(2)} ${perUnit.toFixed(2).padStart(6)} ${c[0].slice(0, 52)}`);
      }
    }
  }
}

console.log('\nDekking per winkel (ingrediënten gevonden, waarvan biologisch):');
let ok = Object.keys(stores).length >= 3;
for (const [storeId, store] of Object.entries(stores)) {
  // De voorraadkast telt apart: een winkel zonder nootmuskaat is nog steeds een winkel waar je de box kunt halen.
  const found = INGREDIENTS.filter((i) => store.items[i.id]).length;
  const bio = INGREDIENTS.filter((i) => store.items[i.id]?.some((c) => c[4] === 1)).length;
  const missing = INGREDIENTS.filter((i) => !store.items[i.id]).map((i) => i.id);
  const noStock = PANTRY.filter((i) => !store.items[i.id]).map((i) => i.id);
  const stockBio = PANTRY.filter((i) => store.items[i.id]?.some((c) => c[4] === 1)).length;
  console.log(`  ${storeId.padEnd(9)} ${found}/${INGREDIENTS.length}, bio ${bio}${missing.length ? `  mist: ${missing.join(', ')}` : ''}`);
  console.log(`  ${''.padEnd(9)} voorraadkast ${PANTRY.length - noStock.length}/${PANTRY.length}, bio ${stockBio}${noStock.length ? `  mist: ${noStock.join(', ')}` : ''}`);
  if (REQUIRED.includes(storeId) && found / INGREDIENTS.length < MIN_COVERAGE) ok = false;
}
for (const id of REQUIRED) if (!stores[id]) ok = false;

if (!ok) {
  console.error('\nTe weinig producten gevonden. De oude prijzen blijven staan.');
  process.exit(1);
}

if (!reportIds) {
  const lines = Object.entries(stores).map(([storeId, store]) => {
    const items = Object.entries(store.items).map(([id, list]) => `      ${JSON.stringify(id)}: ${JSON.stringify(list)}`);
    return `    ${JSON.stringify(storeId)}: {\n     "url": ${JSON.stringify(store.url)},\n     "items": {\n${items.join(',\n')}\n     }\n    }`;
  });
  const json = `{\n  "date": ${JSON.stringify(date)},\n  "source": "Checkjebon",\n  "stores": {\n${lines.join(',\n')}\n  }\n}\n`;
  JSON.parse(json);
  await writeFile(OUT, json);
  console.log(`\nPrijzen van ${date} weggeschreven.`);
}
