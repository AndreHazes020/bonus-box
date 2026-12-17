/** Maakt een productnaam vergelijkbaar: kleine letters, geen accenten, geen leestekens. */
export function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/bio\s*\+/g, 'bio ')
    .replace(/&/g, ' en ')
    .replace(/[^a-z0-9%]+/g, ' ')
    .trim();
}

const BIO = /\b(bio|biologisch|biologische|organic|eko|demeter|biotoday|biobandits)\b/;
const NOT_BIO = /\b(afbreekbaar|biogarde|biotex)\b/;

/** Is dit product biologisch, afgaand op de (genormaliseerde) naam? */
export function isBio(normName: string): boolean {
  return BIO.test(normName) && !NOT_BIO.test(normName);
}

// Woorden die niets zeggen over wat het product is: huismerken, keurmerken, verpakking.
const NOISE = new Set([
  'ah', 'jumbo', 'plus', 'dirk', 'spar', 'dekamarkt', 'deka', 'dekavers', 'hoogvliet', 'woon', 'gwoon',
  'de', 'beste', 'markant', 'basic', 'budget', 'everyday', 'perfekt', 'excellent', 'terra',
  'bio', 'biologisch', 'biologische', 'organic', 'eko', 'biotoday', 'today', 'smaakt', 'fairtrade',
  'vers', 'verse', 'hollandse', 'hollands', 'nederlandse', 'nederland', 'nl',
  'net', 'netje', 'zak', 'zakje', 'bak', 'bakje', 'schaal', 'schaaltje', 'los', 'losse', 'pak', 'doos',
  'voordeel', 'voordeelverpakking', 'voordeelpak', 'grootverpakking', 'familiepak', 'familieverpakking',
  'xl', 'xxl', 'ca', 'per', 'stuk', 'stuks', 'st', 'x', 'kg', 'g', 'gr', 'gram', 'ml', 'l', 'liter', 'kilo', 'cl',
  'klasse', 'i', 'ii', 'kwaliteit', 'van', 'goede', 'aarde', 'neutraal', 'sanlucar',
]);
const NUMBERISH = /^\d+([.,]\d+)?(g|gr|gram|kg|ml|l|cl|st|x)?$/;

/** De kern van een naam: wat overblijft zonder merk, keurmerk, maat en verpakking. */
export function core(normName: string): string {
  return normName
    .split(' ')
    .filter((t) => t && !NOISE.has(t) && !NUMBERISH.test(t))
    .join(' ');
}
