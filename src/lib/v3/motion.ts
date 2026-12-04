/**
 * Pure numbers behind the home page's scroll motion (4 Dec 2026, ideas studied on tangents.ventures and
 * rebuilt in Itqan's own pixel language). No DOM here, so every rule is unit tested; the components in
 * src/components/v3 (StepFields, ScrollMotion, Nav) only measure the page and apply these.
 */
import { ROSE, SYMBOL_CELLS, cellColor } from './brand';

export const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));

/** Ease out quart: fast at first, gentle at the end. Used by the counters. */
export const easeOutQuart = (t: number): number => 1 - Math.pow(1 - clamp01(t), 4);

/**
 * How far a block has travelled through a band of the window: 0 while its top is still below `start`
 * (a share of the window height), 1 once its bottom has risen to `end`. Linear in between.
 */
export function bandProgress(top: number, height: number, viewport: number, start = 0.85, end = 0.45): number {
  const from = viewport * start;
  const to = viewport * end - Math.max(0, height);
  if (from <= to) return top <= to ? 1 : 0;
  return clamp01((from - top) / (from - to));
}

/** How full the rail over step `i` of `n` is, when the list has travelled `progress` of its band. */
export function stepFill(progress: number, i: number, n: number): number {
  if (n <= 0) return 1;
  return clamp01(clamp01(progress) * n - i);
}

/**
 * How lit word `i` of `n` is. Words light one after another; each takes `soft` words' worth of scroll
 * to go from dim to full, so the light runs along the line instead of flicking word by word.
 */
export function wordLight(progress: number, i: number, n: number, soft = 3): number {
  if (n <= 0) return 1;
  return clamp01((clamp01(progress) * (n + soft) - i) / soft);
}

/**
 * Where a stacked case card sticks: under the nav (`clearance`), or higher when the card is taller than
 * the room left, so its foot is read before the next card slides over it. `step` offsets each card a
 * little so the edges of the stack show.
 */
export function stickyTop(viewport: number, cardHeight: number, clearance: number, index = 0, step = 14, foot = 24): number {
  const wanted = clearance + index * step;
  return Math.round(Math.min(wanted, viewport - cardHeight - foot));
}

/**
 * How covered a stuck card is by the card after it: 0 while the next card's top is a full card height
 * below where this one sticks, 1 once it reaches the same line.
 */
export function coverAmount(nextTop: number, stuckTop: number, height: number): number {
  if (height <= 0) return 0;
  return clamp01((stuckTop + height - nextTop) / height);
}

export interface CountParts {
  prefix: string;
  n: number;
  decimals: number;
  suffix: string;
}

/**
 * A figure that may count up: digits with optional signs or symbols around them, and no letters
 * ("575", "38%", "+12"). "1st" and "الأول" are words, so they stay as they are.
 */
export function parseCount(value: string): CountParts | null {
  const m = /^([^\p{L}\p{N}]*)(\d+)(?:\.(\d+))?([^\p{L}\p{N}]*)$/u.exec(value.trim());
  if (!m) return null;
  const decimals = m[3]?.length ?? 0;
  const n = Number(decimals ? `${m[2]}.${m[3]}` : m[2]);
  if (!Number.isFinite(n)) return null;
  return { prefix: m[1], n, decimals, suffix: m[4] };
}

/** The figure shown `t` (0 to 1) of the way through its count, eased; t = 1 is the exact value. */
export function formatCount(parts: CountParts, t: number): string {
  const v = t >= 1 ? parts.n : parts.n * easeOutQuart(t);
  return `${parts.prefix}${v.toFixed(parts.decimals)}${parts.suffix}`;
}

/* The How fields: one square module per point, drawn in a unit square. */

export type FieldKind = 'cloud' | 'grid' | 'symbol' | 'orbits';
export const FIELD_KINDS: readonly FieldKind[] = ['cloud', 'grid', 'symbol', 'orbits'];

/** One module: centre in the unit square, its size (0 to 1 of a module), opacity and colour. */
export interface Module {
  x: number;
  y: number;
  s: number;
  a: number;
  color: string;
}

const BONE = '#F5F1EA';

/** A small seeded random source, so the cloud is the same on every visit and in tests. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const CLOUD = (() => {
  const rnd = seeded(7);
  return Array.from({ length: 36 }, () => {
    // Box-Muller: a loose cluster around the centre, held inside the square.
    const r = Math.sqrt(-2 * Math.log(1 - rnd() * 0.999)) * 0.16;
    const th = rnd() * Math.PI * 2;
    return { x: 0.5 + Math.cos(th) * r, y: 0.5 + Math.sin(th) * r, ph: rnd() * Math.PI * 2 };
  });
})();

/** Module side in unit-square terms: 15 modules span the square (the symbol is 12 tall with margin). */
export const MODULE = 1 / 15;
const pad = (v: number) => Math.min(1 - MODULE, Math.max(MODULE, v));

/** Briefing: what we hear is loose, so the modules drift in a cluster. One rose module is the signal. */
function cloud(t: number): Module[] {
  return CLOUD.map((p, i) => ({
    x: pad(p.x + Math.sin(t * 0.7 + p.ph) * 0.035),
    y: pad(p.y + Math.cos(t * 0.55 + p.ph) * 0.035),
    s: 1,
    a: i === 0 ? 1 : 0.5,
    color: i === 0 ? ROSE : BONE,
  }));
}

/** AI Map: the same work laid out in rows; a slow wave passes over it from the corner. */
function grid(t: number): Module[] {
  const out: Module[] = [];
  for (let r = 0; r < 7; r += 1) {
    for (let c = 0; c < 7; c += 1) {
      const wave = 0.5 + 0.5 * Math.sin(t * 1.4 - (r + c) * 0.55);
      const lit = r === 3 && c === 4;
      out.push({ x: 0.17 + c * (0.66 / 6), y: 0.17 + r * (0.66 / 6), s: 0.45 + 0.55 * wave, a: lit ? 1 : 0.3 + 0.45 * wave, color: lit ? ROSE : BONE });
    }
  }
  return out;
}

/** Pilot: the modules resolve into the Itqan symbol, in its own dusk colours, dot in rose. */
function symbol(): Module[] {
  // 10 x 12 cells; one cell is one module. Centred in the square with a module of margin.
  const ox = (1 - 10 * MODULE) / 2;
  const oy = (1 - 12 * MODULE) / 2;
  return SYMBOL_CELLS.map(([cx, cy], i) => ({
    x: ox + (cx + 0.5) * MODULE,
    y: oy + (cy + 0.5) * MODULE,
    s: 1,
    a: 1,
    color: i === 0 ? ROSE : cellColor(cx, cy),
  }));
}

const RINGS = [
  { r: 0.13, n: 6, w: 0.55 },
  { r: 0.25, n: 10, w: -0.35 },
  { r: 0.37, n: 14, w: 0.22 },
] as const;

/** Run: the system keeps turning. Three rings at their own speeds around one rose module. */
function orbits(t: number): Module[] {
  const out: Module[] = [{ x: 0.5, y: 0.5, s: 1, a: 1, color: ROSE }];
  RINGS.forEach((ring, k) => {
    for (let i = 0; i < ring.n; i += 1) {
      const th = (i / ring.n) * Math.PI * 2 + t * ring.w;
      out.push({ x: 0.5 + Math.cos(th) * ring.r, y: 0.5 + Math.sin(th) * ring.r, s: 0.8, a: 0.75 - k * 0.15, color: BONE });
    }
  });
  return out;
}

/** The modules of one field at time `t` (seconds). The count never changes for a kind. */
export function fieldModules(kind: FieldKind, t: number): Module[] {
  switch (kind) {
    case 'cloud':
      return cloud(t);
    case 'grid':
      return grid(t);
    case 'symbol':
      return symbol();
    default:
      return orbits(t);
  }
}
