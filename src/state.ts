// Pure bouquet state: types, catalogue ids, placement and link encoding.

export const FLOWER_IDS = [
  'rose', 'peony', 'tulip', 'daisy', 'lavender', 'eucalyptus',
  'ranunculus', 'cosmos', 'babysbreath', 'anemone', 'sweetpea', 'fern',
  'lily', 'tigerlily',
] as const;
export const WRAP_IDS = [
  'kraft', 'tissue', 'linen', 'newsprint', 'velvet', 'moon',
  'sage', 'gingham', 'foil', 'noir', 'iridescent', 'burlap',
] as const;
export const RIBBON_IDS = ['blush', 'cream', 'sage', 'wine', 'sky', 'gold'] as const;
export const FONT_COUNT = 3;

export const MAX_STEMS = 24;
export const MAX_NOTE = 280;
export const MAX_NAME = 32;

/**
 * A stem in 3D, relative to the binding point where the ribbon ties:
 *  a = azimuth around the bouquet (degrees, 0..359)
 *  t = how far it leans out from the centre (0 = upright centre, 1 = outer edge)
 *  h = height nudge (-1..1)
 *  s = head scale (0.6..1.5)
 */
export interface Stem {
  f: string;
  a: number;
  t: number;
  h: number;
  s: number;
}

export interface Bouquet {
  v: 1;
  stems: Stem[];
  wrap: string;
  ribbon: string;
  note: string;
  font: number;
  to: string;
  from: string;
}

export function emptyBouquet(): Bouquet {
  return { v: 1, stems: [], wrap: 'kraft', ribbon: 'blush', note: '', font: 0, to: '', from: '' };
}

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const round = (n: number, d = 0) => { const k = 10 ** d; return Math.round(n * k) / k; };

export function clampStem(s: Stem): Stem {
  return {
    f: s.f,
    a: round((((s.a % 360) + 360) % 360)),
    t: round(clamp(s.t, 0, 1), 2),
    h: round(clamp(s.h, -1, 1), 2),
    s: round(clamp(s.s, 0.6, 1.5), 2),
  };
}

/** Phyllotaxis placement: each new stem lands in the next natural gap of the dome. */
export function placeFor(index: number): { a: number; t: number } {
  return { a: (index * 137.508) % 360, t: Math.min(1, 0.21 * Math.sqrt(index + 0.15)) };
}

export function addStem(b: Bouquet, f: string): Bouquet | null {
  if (b.stems.length >= MAX_STEMS) return null;
  const p = placeFor(b.stems.length);
  const jitter = ((b.stems.length * 37) % 11) / 100;
  const stem = clampStem({ f, a: p.a, t: p.t, h: 0, s: 0.95 + jitter });
  return { ...b, stems: [...b.stems, stem] };
}

/** Re-flow every stem into the natural dome order (keeps flower types and sizes). */
export function rearrange(b: Bouquet): Bouquet {
  return { ...b, stems: b.stems.map((st, i) => clampStem({ ...st, ...placeFor(i), h: 0 })) };
}

// ---------- encoding ----------

function toBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  bytes.forEach(b => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(s: string): string {
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
  const bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
}

export function encode(b: Bouquet): string {
  const compact = {
    v: 1,
    s: b.stems.map(st => [st.f, st.a, st.t, st.h, st.s]),
    w: b.wrap, r: b.ribbon, n: b.note, f: b.font, t: b.to, m: b.from,
  };
  return toBase64Url(JSON.stringify(compact));
}

const str = (v: unknown, max: number) => (typeof v === 'string' ? Array.from(v).slice(0, max).join('') : '');
const num = (v: unknown) => (typeof v === 'number' && isFinite(v) ? v : 0);

export function decode(s: string): Bouquet | null {
  if (!s) return null;
  let raw: any;
  try { raw = JSON.parse(fromBase64Url(s)); } catch { return null; }
  if (!raw || typeof raw !== 'object' || raw.v !== 1 || !Array.isArray(raw.s)) return null;

  const stems: Stem[] = [];
  for (const it of raw.s) {
    if (!Array.isArray(it) || !(FLOWER_IDS as readonly string[]).includes(it[0])) continue;
    stems.push(clampStem({ f: it[0], a: num(it[1]), t: num(it[2]), h: num(it[3]), s: num(it[4]) || 1 }));
    if (stems.length >= MAX_STEMS) break;
  }
  const d = emptyBouquet();
  return {
    v: 1,
    stems,
    wrap: (WRAP_IDS as readonly string[]).includes(raw.w) ? raw.w : d.wrap,
    ribbon: (RIBBON_IDS as readonly string[]).includes(raw.r) ? raw.r : d.ribbon,
    note: str(raw.n, MAX_NOTE),
    font: clamp(Math.floor(num(raw.f)), 0, FONT_COUNT - 1),
    to: str(raw.t, MAX_NAME),
    from: str(raw.m, MAX_NAME),
  };
}
