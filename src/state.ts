// Pure bouquet state: types, catalogue ids, placement and link encoding.

export const FLOWER_IDS = [
  'rose', 'peony', 'tulip', 'daisy', 'lavender', 'eucalyptus',
  'ranunculus', 'cosmos', 'babysbreath', 'anemone', 'sweetpea', 'fern',
] as const;
export const WRAP_IDS = ['kraft', 'tissue', 'linen', 'newsprint', 'velvet', 'moon'] as const;
export const RIBBON_IDS = ['blush', 'cream', 'sage', 'wine', 'sky', 'gold'] as const;
export const FONT_COUNT = 3;

export const MAX_STEMS = 24;
export const MAX_NOTE = 280;
export const MAX_NAME = 32;

/** Stage geometry (SVG viewBox units) shared by renderer and state. */
export const STAGE = { w: 360, h: 520, bindX: 180, bindY: 360, minX: 40, maxX: 320, minY: 50, maxY: 262 };

export interface Stem {
  f: string; // flower id
  x: number; // head x
  y: number; // head y
  r: number; // head tilt, degrees
  s: number; // scale, 0.6..1.4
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
    x: round(clamp(s.x, STAGE.minX, STAGE.maxX)),
    y: round(clamp(s.y, STAGE.minY, STAGE.maxY)),
    r: round(clamp(s.r, -60, 60)),
    s: round(clamp(s.s, 0.6, 1.4), 2),
  };
}

/** Golden-angle dome placement so new stems fan out naturally. */
export function placeFor(index: number): { x: number; y: number; r: number } {
  const golden = 2.39996;
  const radius = 22 * Math.sqrt(index + 0.5);
  const a = index * golden;
  const x = STAGE.bindX + Math.cos(a) * radius * 1.25;
  const y = 175 + Math.sin(a) * radius * 0.8 + index * 0.8;
  return { x, y, r: (x - STAGE.bindX) * 0.18 };
}

export function addStem(b: Bouquet, f: string): Bouquet | null {
  if (b.stems.length >= MAX_STEMS) return null;
  const p = placeFor(b.stems.length);
  const jitter = ((b.stems.length * 37) % 11) / 100;
  const stem = clampStem({ f, x: p.x, y: p.y, r: p.r, s: 0.95 + jitter });
  return { ...b, stems: [...b.stems, stem] };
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
    s: b.stems.map(st => [st.f, st.x, st.y, st.r, st.s]),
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
    stems.push(clampStem({ f: it[0], x: num(it[1]), y: num(it[2]), r: num(it[3]), s: num(it[4]) || 1 }));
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
