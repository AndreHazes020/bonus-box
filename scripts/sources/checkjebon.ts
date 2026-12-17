import { readFile } from 'node:fs/promises';
import type { RawProduct } from '../../src/engine/match';

/** Wat een prijsbron per winkel moet aanleveren. Een officiële API kan hetzelfde teruggeven. */
export interface SourceStore {
  id: string;
  /** Adres waar je de link van een product achter plakt om bij de productpagina te komen. */
  urlPrefix: string;
  products: RawProduct[];
}

/** Wat een prijsbron teruggeeft: de winkels, en van welke dag de prijzen zijn. */
export interface Source {
  stores: SourceStore[];
  /** De dag waarop de bron voor het laatst is bijgewerkt, als jjjj-mm-dd. */
  date: string;
}

const REPO = 'supermarkt/checkjebon';
const FILE = 'data/supermarkets.json';

interface CheckjebonStore {
  n: string;
  u?: string;
  d?: { n?: string; l?: string; p?: number; s?: string }[];
}

/** De kalenderdag in Nederland waarop iets gebeurde. */
const dutchDay = (moment: string): string => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Amsterdam' }).format(new Date(moment));

/**
 * Zoekt op wanneer Checkjebon de prijzen voor het laatst heeft bijgewerkt. Dat is niet
 * elke dag, dus de dag waarop wij ze ophalen zegt niets over hoe oud ze zijn.
 */
async function latestVersion(): Promise<{ sha: string; date: string }> {
  const headers: Record<string, string> = { accept: 'application/vnd.github+json', 'user-agent': 'prijzen-bijwerken' };
  if (process.env.GITHUB_TOKEN) headers.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const res = await fetch(`https://api.github.com/repos/${REPO}/commits?path=${FILE}&per_page=1`, { headers });
  if (!res.ok) throw new Error(`GitHub gaf ${res.status} terug bij het opzoeken van de laatste prijzen`);
  const [latest] = (await res.json()) as { sha?: string; commit?: { committer?: { date?: string } } }[];
  const moment = latest?.commit?.committer?.date;
  if (!latest?.sha || !moment) throw new Error('GitHub zegt niet van wanneer de laatste prijzen zijn');
  return { sha: latest.sha, date: dutchDay(moment) };
}

/**
 * Open prijsdata van Checkjebon (checkjebon.nl). Met een lokaal bestand moet je er zelf
 * bij zeggen van welke dag het is.
 */
export async function loadCheckjebon(local?: { path: string; date: string }): Promise<Source> {
  let text: string;
  let date: string;
  if (local) {
    text = await readFile(local.path, 'utf8');
    date = local.date;
  } else {
    const version = await latestVersion();
    // Precies de versie waar de datum bij hoort, ook als er tijdens het ophalen een nieuwe verschijnt.
    const res = await fetch(`https://raw.githubusercontent.com/${REPO}/${version.sha}/${FILE}`);
    if (!res.ok) throw new Error(`Checkjebon gaf ${res.status} terug`);
    text = await res.text();
    date = version.date;
  }
  const raw = JSON.parse(text) as CheckjebonStore[];
  const stores = raw.map((store) => ({
    id: store.n,
    urlPrefix: store.u ?? '',
    products: (store.d ?? [])
      .filter((p) => typeof p.n === 'string' && typeof p.p === 'number')
      .map((p) => ({ name: p.n as string, link: p.l ?? '', price: p.p as number, size: p.s ?? '' })),
  }));
  return { stores, date };
}
