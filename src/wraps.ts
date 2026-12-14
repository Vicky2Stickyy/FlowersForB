// Wrapping papers and ribbons, all drawn in SVG.

export interface WrapDef {
  id: string;
  name: string;
  back: string;   // fill for back flap
  front: string;  // fill for front cone
  fold: string;   // fold/crease line colour
  swatch: string; // CSS background for the picker
  defs: string;   // pattern defs
  overlay?: string; // optional fill drawn over front (pattern)
  frontOpacity?: number;
}

export const WRAPS: WrapDef[] = [
  {
    id: 'kraft', name: 'Kraft paper', back: '#b98d63', front: '#c9a079', fold: '#9e7650',
    swatch: 'linear-gradient(135deg,#d0a982,#b38557)',
    defs: `<pattern id="wp-kraft" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(20)">
      <path d="M0 3 h6 M8 10 h5 M3 7 h3" stroke="#a9805a" stroke-width=".7" opacity=".55"/></pattern>`,
    overlay: 'url(#wp-kraft)',
  },
  {
    id: 'tissue', name: 'Blush tissue', back: '#f3c9cc', front: '#f7d8d8', fold: '#e6aeb3',
    swatch: 'linear-gradient(135deg,#fbe3e2,#efbcc1)', defs: '', frontOpacity: 0.82,
  },
  {
    id: 'linen', name: 'Linen', back: '#e3d8c6', front: '#ede4d5', fold: '#c9baa2',
    swatch: 'repeating-linear-gradient(45deg,#efe6d7 0 3px,#e2d6c3 3px 6px)',
    defs: `<pattern id="wp-linen" width="6" height="6" patternUnits="userSpaceOnUse">
      <path d="M0 0 L6 6 M6 0 L0 6" stroke="#cdbfa8" stroke-width=".5" opacity=".6"/></pattern>`,
    overlay: 'url(#wp-linen)',
  },
  {
    id: 'newsprint', name: 'Old newsprint', back: '#e2ddd1', front: '#ebe6db', fold: '#bdb6a6',
    swatch: 'repeating-linear-gradient(0deg,#ece7dc 0 4px,#cfc8b9 4px 5px)',
    defs: `<pattern id="wp-news" width="60" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(-8)">
      <path d="M2 4 h22 M28 4 h12 M44 4 h14" stroke="#8f887a" stroke-width="1.6" opacity=".35" stroke-linecap="round"/></pattern>`,
    overlay: 'url(#wp-news)',
  },
  {
    id: 'velvet', name: 'Plum velvet', back: '#3f2a4c', front: '#4e3560', fold: '#2c1d36',
    swatch: 'linear-gradient(135deg,#6a4880,#35233f)',
    defs: `<linearGradient id="wp-velvet" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".45" stop-color="#fff" stop-opacity=".16"/>
      <stop offset=".55" stop-color="#fff" stop-opacity="0"/></linearGradient>`,
    overlay: 'url(#wp-velvet)',
  },
  {
    id: 'moon', name: 'Midnight stars', back: '#1d2546', front: '#263058', fold: '#141a33',
    swatch: 'radial-gradient(circle at 30% 30%,#e9cf86 0 1.5px,transparent 2px) 0 0/10px 10px,#263058',
    defs: `<pattern id="wp-moon" width="34" height="34" patternUnits="userSpaceOnUse">
      <circle cx="6" cy="8" r="1.1" fill="#ecd48d"/><circle cx="24" cy="20" r=".8" fill="#ecd48d"/>
      <path d="M17 4 l1 2.4 2.4 1 -2.4 1 -1 2.4 -1 -2.4 -2.4 -1 2.4 -1z" fill="#ecd48d" opacity=".85"/>
      <circle cx="10" cy="28" r=".7" fill="#fff" opacity=".7"/></pattern>`,
    overlay: 'url(#wp-moon)',
  },
];

export const RIBBONS: { id: string; name: string; color: string; dark: string }[] = [
  { id: 'blush', name: 'Blush', color: '#f2a7b4', dark: '#d9849a' },
  { id: 'cream', name: 'Cream', color: '#f8efdf', dark: '#dccdb3' },
  { id: 'sage', name: 'Sage', color: '#a9bea0', dark: '#86a07c' },
  { id: 'wine', name: 'Wine', color: '#8e2f45', dark: '#6b1f32' },
  { id: 'sky', name: 'Sky', color: '#a9c8e6', dark: '#7fa6cc' },
  { id: 'gold', name: 'Gold', color: '#e4c27a', dark: '#bf9b4d' },
];

export const WRAP_MAP = Object.fromEntries(WRAPS.map(w => [w.id, w]));
export const RIBBON_MAP = Object.fromEntries(RIBBONS.map(r => [r.id, r]));

const BACK_PATH =
  'M150 400 C 92 320 34 220 16 132 Q 40 104 62 118 Q 84 82 112 102 Q 140 68 168 92 Q 196 62 222 92 ' +
  'Q 252 70 270 104 Q 300 86 318 120 Q 338 108 346 134 C 326 222 268 320 210 400 Z';
const FRONT_PATH =
  'M58 282 Q 92 272 120 290 Q 150 276 180 296 Q 210 276 240 290 Q 268 272 302 282 L 196 500 Q 180 508 164 500 Z';

export function wrapBack(id: string): string {
  const w = WRAP_MAP[id] ?? WRAPS[0];
  return `<path d="${BACK_PATH}" fill="${w.back}"/>` +
    (w.overlay ? `<path d="${BACK_PATH}" fill="${w.overlay}"/>` : '') +
    `<path d="M180 400 C 176 300 160 200 140 100 M180 400 C 190 300 210 200 248 96" stroke="${w.fold}" stroke-width="1.2" fill="none" opacity=".5"/>`;
}

export function wrapFront(id: string): string {
  const w = WRAP_MAP[id] ?? WRAPS[0];
  const op = w.frontOpacity ?? 1;
  return `<g opacity="${op}"><path d="${FRONT_PATH}" fill="${w.front}"/>` +
    (w.overlay ? `<path d="${FRONT_PATH}" fill="${w.overlay}"/>` : '') +
    `<path d="M120 290 L 172 496 M240 290 L 188 496" stroke="${w.fold}" stroke-width="1.3" opacity=".55" fill="none"/>` +
    `<path d="M58 282 Q 92 272 120 290 Q 150 276 180 296 Q 210 276 240 290 Q 268 272 302 282" stroke="#fff" stroke-opacity=".25" stroke-width="1.5" fill="none"/></g>`;
}

export function ribbonSvg(id: string): string {
  const r = RIBBON_MAP[id] ?? RIBBONS[0];
  return `<g class="ribbon">
    <path d="M104 352 Q 180 372 256 352 L 254 366 Q 180 386 106 366 Z" fill="${r.color}"/>
    <path d="M180 366 C 160 380 150 420 138 446 L 152 440 L 158 452 C 168 424 176 392 182 370 Z" fill="${r.dark}"/>
    <path d="M180 366 C 198 382 212 414 226 438 L 212 434 L 208 446 C 196 420 186 392 178 370 Z" fill="${r.color}"/>
    <path d="M180 366 C 150 330 118 336 124 356 C 128 374 160 372 180 366 Z" fill="${r.color}"/>
    <path d="M180 366 C 210 330 242 336 236 356 C 232 374 200 372 180 366 Z" fill="${r.color}"/>
    <path d="M180 366 C 160 346 136 348 134 356 M180 366 C 200 346 224 348 226 356" stroke="${r.dark}" stroke-width="1.4" fill="none" opacity=".7"/>
    <ellipse cx="180" cy="366" rx="8" ry="7" fill="${r.dark}"/>
  </g>`;
}

export const ALL_WRAP_DEFS = WRAPS.map(w => w.defs).join('');
