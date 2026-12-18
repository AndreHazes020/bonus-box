import type { ComponentChildren } from 'preact';
import { useMemo } from 'preact/hooks';
import type { Recipe } from '../data/recipes';
import { lookOf, type Bit, type Look, type Tone, type Top } from '../engine/look';

/**
 * Het getekende bord bij een recept. Elk recept krijgt zijn eigen bord: de vorm volgt
 * het soort gerecht, en wat erop ligt volgt de ingrediënten (zie engine/look.ts).
 * Hetzelfde recept ziet er altijd hetzelfde uit.
 */

const INK = '#14361f';
const RIM = '#dfe8d6';
const EDGE = 'rgba(20, 54, 31, 0.26)';
const PAN = '#2c4033';
const PAN_INSIDE = '#42594a';

const FILL: Record<Tone, string> = {
  groen: '#5aa24f',
  donkergroen: '#2f7d46',
  lichtgroen: '#b7d882',
  rood: '#d9533c',
  oranje: '#f29a38',
  geel: '#f7d250',
  paars: '#a43b6c',
  aubergine: '#5e3b72',
  wit: '#fffdf3',
  creme: '#f6e9bd',
  beige: '#dfc296',
  bruin: '#8f5d3d',
  roze: '#e993a8',
};
/** De binnenkant van een halve maan: het vruchtvlees van aubergine, courgette of champignon. */
const FLESH: Partial<Record<Tone, string>> = { aubergine: '#f3ecd4', groen: '#eef4cb', beige: '#f8efdd' };

/** Aardappelpuree: iets boteriger dan een los blokje aardappel, zodat het bord niet bleek wordt. */
const MASH = '#f3dea0';
const PASTA = '#f4da8e';
const PASTA_LINE = '#d9b257';
const RICE = '#fffdf3';
const GRAINS = '#ecd7a0';

type Random = () => number;
interface Spot { x: number; y: number; turn: number }

/** Een vaste reeks "toevallige" getallen per recept, zodat een bord er elke keer hetzelfde uitziet. */
function seeded(text: string): Random {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  let state = hash >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const n1 = (value: number): string => value.toFixed(1);

/** Plekken gelijkmatig verspreid over een cirkel, van binnen naar buiten. De eerste `skip` (het midden) blijven leeg. */
function scatter(rand: Random, count: number, cx: number, cy: number, radius: number, skip = 0): Spot[] {
  const offset = rand() * Math.PI * 2;
  const spots: Spot[] = [];
  for (let k = skip; k < count + skip; k++) {
    const r = radius * Math.sqrt((k + 0.5) / (count + skip));
    const angle = k * 2.39996 + offset;
    spots.push({ x: cx + r * Math.cos(angle) + (rand() - 0.5) * 3, y: cy + r * Math.sin(angle) + (rand() - 0.5) * 3, turn: rand() * 360 });
  }
  return spots;
}

/** Plekken in een rechthoek, voor de bakplaat. */
function grid(rand: Random, columns: number, rows: number, x: number, y: number, width: number, height: number): Spot[] {
  const spots: Spot[] = [];
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      spots.push({
        x: x + ((column + 0.5) / columns) * width + (rand() - 0.5) * 7,
        y: y + ((row + 0.5) / rows) * height + (rand() - 0.5) * 7,
        turn: rand() * 360,
      });
    }
  }
  return spots;
}

/** Een ronde vlek met een licht onregelmatige rand: een schep puree, een plas saus. */
function blob(rand: Random, cx: number, cy: number, radius: number, wobble = 0.07, points = 9): string {
  const ring: [number, number][] = [];
  for (let i = 0; i < points; i++) {
    const angle = (i / points) * Math.PI * 2;
    const r = radius * (1 + (rand() - 0.5) * 2 * wobble);
    ring.push([cx + r * Math.cos(angle), cy + r * Math.sin(angle)]);
  }
  const mid = (a: [number, number], b: [number, number]): [number, number] => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const start = mid(ring[points - 1], ring[0]);
  let path = `M${n1(start[0])} ${n1(start[1])}`;
  for (let i = 0; i < points; i++) {
    const next = mid(ring[i], ring[(i + 1) % points]);
    path += `Q${n1(ring[i][0])} ${n1(ring[i][1])} ${n1(next[0])} ${n1(next[1])}`;
  }
  return `${path}Z`;
}

function Piece({ bit, spot, size = 1 }: { bit: Bit; spot: Spot; size?: number }) {
  const fill = FILL[bit.tone];
  const at = `translate(${n1(spot.x)} ${n1(spot.y)}) rotate(${spot.turn.toFixed(0)}) scale(${size})`;
  switch (bit.form) {
    case 'schijf':
      return <g transform={at}><circle r="5.6" fill={fill} /><circle r="2.7" fill="#fff" opacity=".3" stroke="none" /></g>;
    case 'blok':
      return <rect transform={at} x="-4.8" y="-4.8" width="9.6" height="9.6" rx="2.4" fill={fill} />;
    case 'blad':
      return (
        <g transform={at}>
          <path d="M0-8C6-4.6 6 4.2 0 8-6 4.2-6-4.6 0-8Z" fill={fill} />
          <path d="M0-5v10" fill="none" stroke="#fff" stroke-width="1" opacity=".35" />
        </g>
      );
    case 'stok':
      return <rect transform={at} x="-7.8" y="-2" width="15.6" height="4" rx="2" fill={fill} />;
    case 'bol':
      return <g transform={at} fill={fill}><circle cx="-3.3" cy="1" r="3" /><circle cx="3.1" cy="-1.7" r="3" /><circle cx="1.2" cy="4.3" r="3" /></g>;
    case 'roos':
      return <g transform={at} fill={fill}><circle cx="0" cy="-3.4" r="4.1" /><circle cx="-3.7" cy="2" r="4.1" /><circle cx="3.7" cy="2" r="4.1" /></g>;
    case 'boog':
      return (
        <g transform={at}>
          <path d="M-6.8 2.6A6.8 6.8 0 0 1 6.8 2.6Z" fill={FLESH[bit.tone] ?? fill} />
          <path d="M-6.8 2.6A6.8 6.8 0 0 1 6.8 2.6" fill="none" stroke={fill} stroke-width="2.6" stroke-linecap="round" />
        </g>
      );
    case 'sliert':
      return <path transform={at} d="M-9 0q4.5-5.5 9 0t9 0" fill="none" stroke={fill} stroke-width="2.6" stroke-linecap="round" />;
  }
}

/** Wat er bovenop ligt, rond het punt (x, y). */
function Topping({ top, x, y, rand }: { top: Top; x: number; y: number; rand: Random }) {
  const turn = rand() * 360;
  switch (top) {
    case 'ei':
      return (
        <g>
          {[[-9, -5], [9, 6]].map(([dx, dy], i) => (
            <g key={i} transform={`translate(${n1(x + dx)} ${n1(y + dy)}) rotate(${(turn + i * 70).toFixed(0)})`}>
              <ellipse rx="10" ry="8.4" fill="#fffdf3" />
              <circle cx="1.2" cy="-0.6" r="4.2" fill="#f6b53a" stroke="none" />
            </g>
          ))}
        </g>
      );
    case 'kaas':
      return (
        <g fill="#fffdf3">
          {scatter(rand, 5, x, y, 15).map((spot, i) => (
            <rect key={i} transform={`translate(${n1(spot.x)} ${n1(spot.y)}) rotate(${spot.turn.toFixed(0)})`} x="-3" y="-3" width="6" height="6" rx="1.2" />
          ))}
        </g>
      );
    case 'zalm':
      return (
        <g transform={`translate(${n1(x)} ${n1(y)}) rotate(${(-28 + rand() * 20).toFixed(0)})`}>
          <rect x="-15" y="-8" width="30" height="16" rx="6.5" fill="#f4a08a" />
          <path d="M-7-6.5l-3.5 13M0.5-6.5l-3.5 13M8-6.5l-3.5 13" fill="none" stroke="#fcd9cd" stroke-width="1.7" stroke-linecap="round" />
        </g>
      );
    case 'vis':
      return (
        <g fill="#f1e3d0">
          {scatter(rand, 3, x, y, 12).map((spot, i) => (
            <rect key={i} transform={`translate(${n1(spot.x)} ${n1(spot.y)}) rotate(${spot.turn.toFixed(0)})`} x="-6.5" y="-4" width="13" height="8" rx="3.6" />
          ))}
        </g>
      );
    case 'kip':
      return (
        <g>
          {scatter(rand, 3, x, y, 13).map((spot, i) => (
            <g key={i} transform={`translate(${n1(spot.x)} ${n1(spot.y)}) rotate(${spot.turn.toFixed(0)})`}>
              <ellipse rx="8" ry="6" fill="#e3a95f" />
              <path d="M-3.5-1.5q3.5 2.6 7 0" fill="none" stroke="#b97a33" stroke-width="1.5" stroke-linecap="round" />
            </g>
          ))}
        </g>
      );
    case 'gehakt':
      return (
        <g fill="#8f5d3d">
          {scatter(rand, 8, x, y, 15).map((spot, i) => <circle key={i} cx={n1(spot.x)} cy={n1(spot.y)} r={n1(2.7 + rand() * 1.1)} />)}
        </g>
      );
    case 'bonen':
      return (
        <g fill="#e0873f" stroke="#a85a22" stroke-width="1">
          {scatter(rand, 9, x, y, 24).map((spot, i) => (
            <ellipse key={i} transform={`translate(${n1(spot.x)} ${n1(spot.y)}) rotate(${spot.turn.toFixed(0)})`} rx="4.3" ry="2.9" />
          ))}
        </g>
      );
    case 'tofu':
      return (
        <g fill="#f3d58c">
          {scatter(rand, 4, x, y, 14).map((spot, i) => (
            <rect key={i} transform={`translate(${n1(spot.x)} ${n1(spot.y)}) rotate(${spot.turn.toFixed(0)})`} x="-4.4" y="-4.4" width="8.8" height="8.8" rx="1.8" stroke="#c99a45" stroke-width="1" />
          ))}
        </g>
      );
  }
}

function Dollop({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${n1(x)} ${n1(y)})`}>
      <circle r="9" fill="#fffdf3" />
      <path d="M-3.6 1.6a3.8 3.8 0 1 1 3.8 3.8" fill="none" stroke="#d6d0bb" stroke-width="1.5" stroke-linecap="round" />
    </g>
  );
}

function Seeds({ spots }: { spots: Spot[] }) {
  return (
    <g fill="#6d5626" stroke="none">
      {spots.map((spot, i) => (
        <ellipse key={i} transform={`translate(${n1(spot.x)} ${n1(spot.y)}) rotate(${spot.turn.toFixed(0)})`} rx="2.1" ry="1.2" />
      ))}
    </g>
  );
}

/** Rijstkorrels of couscous op de plekken die je meegeeft. */
function GrainMarks({ kind, spots }: { kind: 'rijst' | 'korrel'; spots: Spot[] }) {
  if (kind === 'korrel') {
    return <g fill="#cfb26a" stroke="none">{spots.map((spot, i) => <circle key={i} cx={n1(spot.x)} cy={n1(spot.y)} r="1.1" />)}</g>;
  }
  return (
    <g fill="none" stroke="#d9d2b8" stroke-width="1.6" stroke-linecap="round">
      {spots.map((spot, i) => <path key={i} transform={`translate(${n1(spot.x)} ${n1(spot.y)}) rotate(${spot.turn.toFixed(0)})`} d="M-2 0h4" />)}
    </g>
  );
}

function Pieces({ bits, spots, size }: { bits: Bit[]; spots: Spot[]; size?: number }) {
  if (!bits.length) return null;
  return <>{spots.map((spot, i) => <Piece key={i} bit={bits[i % bits.length]} spot={spot} size={size} />)}</>;
}

function Tops({ look, x, y, rand }: { look: Look; x: number; y: number; rand: Random }) {
  // Twee dingen bovenop: het belangrijkste in het midden, het andere eromheen.
  return <>{look.tops.slice().reverse().map((top) => <Topping key={top} top={top} x={x} y={y} rand={rand} />)}</>;
}

function Plate({ children }: { children: ComponentChildren }) {
  return (
    <>
      <circle cx="60" cy="60" r="56" fill="#fff" stroke={INK} stroke-width="2.6" />
      <circle cx="60" cy="60" r="44" fill="none" stroke={RIM} stroke-width="1.6" />
      <g stroke={EDGE} stroke-width=".9">{children}</g>
    </>
  );
}

function Bowl({ fill, children }: { fill: string; children: ComponentChildren }) {
  return (
    <>
      <circle cx="60" cy="60" r="56" fill="#fff" stroke={INK} stroke-width="2.6" />
      <circle cx="60" cy="60" r="47" fill={fill} stroke={RIM} stroke-width="1.6" />
      <g stroke={EDGE} stroke-width=".9">{children}</g>
    </>
  );
}

function draw(recipe: Recipe) {
  const look = lookOf(recipe);
  const rand = seeded(recipe.id);
  const sauce = look.sauce ? FILL[look.sauce] : null;
  const turn = Math.round(rand() * 360);
  const hasTops = look.tops.length > 0;

  switch (look.dish) {
    case 'pasta': {
      const strands = Array.from({ length: 7 }, () => {
        const a = rand() * Math.PI * 2;
        const b = a + Math.PI * (0.55 + rand() * 0.9);
        const c = rand() * Math.PI * 2;
        return `M${n1(60 + 27 * Math.cos(a))} ${n1(60 + 27 * Math.sin(a))}Q${n1(60 + 14 * Math.cos(c))} ${n1(60 + 14 * Math.sin(c))} ${n1(60 + 27 * Math.cos(b))} ${n1(60 + 27 * Math.sin(b))}`;
      });
      return (
        <Plate>
          <path d={blob(rand, 60, 60, 35, 0.05, 11)} fill={PASTA} />
          <path d={strands.join('')} fill="none" stroke={PASTA_LINE} stroke-width="2.2" stroke-linecap="round" />
          {sauce && <path d={blob(rand, 60 + (rand() - 0.5) * 6, 60 + (rand() - 0.5) * 6, 21, 0.12)} fill={sauce} />}
          <Pieces bits={look.bits} spots={scatter(rand, look.bits.length > 1 ? 9 : 7, 60, 60, 28, hasTops ? 2 : 0)} />
          <Tops look={look} x={60} y={60} rand={rand} />
          {look.seeds && <Seeds spots={scatter(rand, 7, 60, 60, 26)} />}
        </Plate>
      );
    }
    case 'kom': {
      const empty = '#f4f1e2';
      if (!look.grain) {
        return (
          <Bowl fill={sauce ?? empty}>
            <Pieces bits={look.bits} spots={scatter(rand, 10, 60, 60, 36, hasTops ? 2 : 0)} />
            <Tops look={look} x={60} y={60} rand={rand} />
            {look.dollop && <Dollop x={76} y={44} />}
            {look.seeds && <Seeds spots={scatter(rand, 7, 60, 60, 30)} />}
          </Bowl>
        );
      }
      // Links het graan, rechts de rest. Het geheel is per recept een stukje gedraaid.
      const right = scatter(rand, 26, 60, 60, 39).filter((spot) => spot.x > 66);
      const left = scatter(rand, 34, 60, 60, 41).filter((spot) => spot.x < 52);
      return (
        <Bowl fill={empty}>
          <g transform={`rotate(${turn} 60 60)`}>
            <path d="M60 13A47 47 0 0 0 60 107C52 91 70 77 58 60 48 45 68 30 60 13Z" fill={look.grain === 'rijst' ? RICE : GRAINS} />
            {sauce && <path d="M60 13A47 47 0 0 1 60 107C52 91 70 77 58 60 48 45 68 30 60 13Z" fill={sauce} />}
            <GrainMarks kind={look.grain === 'rijst' ? 'rijst' : 'korrel'} spots={left} />
            <Pieces bits={look.bits} spots={right.slice(0, 8)} />
            <Tops look={look} x={80} y={60} rand={rand} />
            {look.dollop && <Dollop x={62} y={38} />}
            {look.seeds && <Seeds spots={right.slice(8, 15)} />}
          </g>
        </Bowl>
      );
    }
    case 'soep':
      return (
        <Bowl fill={sauce ?? FILL.creme}>
          <circle cx="60" cy="60" r="40" fill="none" stroke="#fff" stroke-width="2.4" opacity=".2" />
          <Pieces bits={look.bits} spots={scatter(rand, 6, 60, 60, 33, 2)} size={0.85} />
          {look.dollop && (
            <path
              transform={`rotate(${turn} 60 60)`} d="M46 60c0-9 7-15 15-15s14 6 14 13-5 12-12 12-10-4-10-9 3-8 7-8"
              fill="none" stroke="#fffdf3" stroke-width="4" stroke-linecap="round" opacity=".95"
            />
          )}
          {look.seeds && <Seeds spots={scatter(rand, 9, 60, 60, 24)} />}
        </Bowl>
      );
    case 'stamppot':
      return (
        <Plate>
          <path d={blob(rand, 60, 60, 36, 0.06, 11)} fill={look.sauce === 'roze' ? FILL.roze : MASH} />
          <path d={blob(rand, 56, 55, 24, 0.08)} fill="#fff" opacity=".3" stroke="none" />
          <Pieces bits={look.bits} spots={scatter(rand, 13, 60, 60, 30, hasTops ? 3 : 0)} size={0.8} />
          <Tops look={look} x={60} y={60} rand={rand} />
          {look.seeds && <Seeds spots={scatter(rand, 8, 60, 60, 28)} />}
        </Plate>
      );
    case 'salade': {
      const bed = look.grain === 'korrel';
      return (
        <Plate>
          {bed && <path d={blob(rand, 60, 60, 35, 0.06, 11)} fill={GRAINS} />}
          {bed && <GrainMarks kind="korrel" spots={scatter(rand, 30, 60, 60, 31)} />}
          <Pieces bits={look.bits} spots={scatter(rand, 12, 60, 60, 31, hasTops ? 2 : 0)} />
          {sauce && (
            <path
              transform={`rotate(${turn} 60 60)`} d="M36 52q6-7 12 0t12 0 12 0 12 0M40 68q6-7 12 0t12 0 12 0"
              fill="none" stroke={sauce} stroke-width="3.2" stroke-linecap="round"
            />
          )}
          <Tops look={look} x={60} y={60} rand={rand} />
          {look.dollop && <Dollop x={80} y={76} />}
          {look.seeds && <Seeds spots={scatter(rand, 8, 60, 60, 30)} />}
        </Plate>
      );
    }
    case 'bakplaat': {
      // Met saus is het een ovenschaal, anders een bakplaat met bakpapier.
      const inside = sauce ?? '#fbf6e6';
      return (
        <>
          <rect x="4" y="18" width="112" height="84" rx="13" fill={sauce ? '#fff' : '#ccd6cc'} stroke={INK} stroke-width="2.6" />
          <rect x="12" y="26" width="96" height="68" rx="6" fill={inside} stroke={sauce ? RIM : '#e7dfc6'} stroke-width="1.4" />
          <g stroke={EDGE} stroke-width=".9">
            {look.grain === 'pasta' && (
              <g fill={PASTA}>
                {grid(rand, 5, 3, 16, 30, 88, 60).map((spot, i) => (
                  <rect key={i} transform={`translate(${n1(spot.x)} ${n1(spot.y)}) rotate(${spot.turn.toFixed(0)})`} x="-6" y="-2.4" width="12" height="4.8" rx="2.2" />
                ))}
              </g>
            )}
            <Pieces bits={look.bits} spots={grid(rand, 4, 3, 17, 31, 86, 58)} size={1.05} />
            <Tops look={look} x={hasTops && look.dollop ? 52 : 60} y={60} rand={rand} />
            {look.dollop && <Dollop x={92} y={78} />}
            {look.seeds && <Seeds spots={grid(rand, 4, 2, 20, 34, 80, 52)} />}
          </g>
        </>
      );
    }
    case 'koekenpan':
      return (
        <>
          <path d="M84 36L108 12" fill="none" stroke={INK} stroke-width="11" stroke-linecap="round" />
          <path d="M90 30L107 13" fill="none" stroke={PAN_INSIDE} stroke-width="4.5" stroke-linecap="round" />
          <circle cx="54" cy="66" r="46" fill={PAN} stroke={INK} stroke-width="2.6" />
          <circle cx="54" cy="66" r="39" fill={PAN_INSIDE} />
          <g stroke={EDGE} stroke-width=".9">
            {sauce && <path d={blob(rand, 54, 66, 36, 0.04, 12)} fill={sauce} />}
            <Pieces bits={look.bits} spots={scatter(rand, 10, 54, 66, 30, hasTops ? 2 : 0)} />
            <Tops look={look} x={54} y={66} rand={rand} />
            {look.dollop && <Dollop x={70} y={50} />}
            {look.seeds && <Seeds spots={scatter(rand, 8, 54, 66, 28)} />}
          </g>
        </>
      );
    case 'wok':
      return (
        <>
          <rect x="1" y="50" width="14" height="20" rx="6" fill={INK} />
          <rect x="105" y="50" width="14" height="20" rx="6" fill={INK} />
          <circle cx="60" cy="60" r="51" fill={PAN} stroke={INK} stroke-width="2.6" />
          <circle cx="60" cy="60" r="43" fill={PAN_INSIDE} />
          <g stroke={EDGE} stroke-width=".9">
            {look.grain && (
              <g fill="none" stroke={RICE} stroke-width="2" stroke-linecap="round">
                {scatter(rand, 34, 60, 60, 37).map((spot, i) => (
                  <path key={i} transform={`translate(${n1(spot.x)} ${n1(spot.y)}) rotate(${spot.turn.toFixed(0)})`} d="M-2.2 0h4.4" />
                ))}
              </g>
            )}
            <Pieces bits={look.bits} spots={scatter(rand, 12, 60, 60, 34, hasTops ? 2 : 0)} />
            <Tops look={look} x={60} y={60} rand={rand} />
            {sauce && (
              <path
                transform={`rotate(${turn} 60 60)`} d="M38 54q6-7 12 0t12 0 12 0 10 0M44 70q6-7 12 0t12 0 10 0"
                fill="none" stroke={sauce} stroke-width="3.2" stroke-linecap="round"
              />
            )}
            {look.seeds && <Seeds spots={scatter(rand, 8, 60, 60, 32)} />}
          </g>
        </>
      );
  }
}

export function Prakkie({ recipe, class: className }: { recipe: Recipe; class?: string }) {
  const art = useMemo(() => draw(recipe), [recipe.id]);
  return (
    <svg class={`prakkie${className ? ` ${className}` : ''}`} viewBox="0 0 120 120" aria-hidden="true" focusable="false">
      {art}
    </svg>
  );
}
