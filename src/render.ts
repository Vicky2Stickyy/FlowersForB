// Composes a full bouquet SVG from state.
import { Bouquet, STAGE } from './state';
import { FLOWER_MAP, FLOWER_DEFS, headSvg } from './flowers';
import { wrapBack, wrapFront, ribbonSvg, ALL_WRAP_DEFS } from './wraps';

export const FONTS = [
  { name: 'Loopy', css: "'Caveat', cursive" },
  { name: 'Elegant', css: "'Dancing Script', cursive" },
  { name: 'Scribbled', css: "'Homemade Apple', cursive" },
];

const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

function stemPath(x: number, y: number): string {
  const { bindX, bindY } = STAGE;
  const endX = bindX + (x - bindX) * 0.07;
  const c1x = x + (bindX - x) * 0.15;
  const c1y = y + (bindY - y) * 0.55;
  return `M${x.toFixed(1)} ${(y + 6).toFixed(1)} Q ${c1x.toFixed(1)} ${c1y.toFixed(1)} ${bindX} ${bindY} L ${endX.toFixed(1)} 514`;
}

function leafAt(x: number, y: number, color: string, flip: boolean): string {
  const { bindX, bindY } = STAGE;
  const lx = x + (bindX - x) * 0.35;
  const ly = y + (bindY - y) * 0.35;
  const s = flip ? -1 : 1;
  return `<path d="M${lx.toFixed(1)} ${ly.toFixed(1)} q ${12 * s} -14 ${24 * s} -10 q ${-10 * s} 12 ${-24 * s} 10 Z" fill="${color}" opacity=".9"/>`;
}

export interface RenderOpts {
  selected?: number;
  showTag?: boolean;
  className?: string;
}

export function bouquetSvg(b: Bouquet, opts: RenderOpts = {}): string {
  // Draw back-to-front: lower heads (bigger y) later so they overlap those behind.
  const order = b.stems.map((s, i) => ({ s, i })).sort((a, z) => a.s.y - z.s.y);

  let stems = '';
  let heads = '';
  for (const { s, i } of order) {
    const fl = FLOWER_MAP[s.f];
    if (!fl) continue;
    stems += `<path d="${stemPath(s.x, s.y)}" stroke="${fl.stem}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
    if (fl.leaf) stems += leafAt(s.x, s.y, fl.stem, s.x > STAGE.bindX);
    const sel = opts.selected === i ? ' selected' : '';
    heads += `<g class="head${sel}" data-i="${i}" transform="translate(${s.x} ${s.y}) rotate(${s.r}) scale(${s.s})">` +
      `<g class="bloom" style="--d:${(i * 0.07).toFixed(2)}s"><g class="sway" style="--sd:${((i * 0.73) % 4).toFixed(2)}s">` +
      (sel ? `<circle r="36" class="halo"/>` : '') +
      `<circle r="30" fill="transparent"/>${headSvg(s.f)}</g></g></g>`;
  }

  const font = FONTS[b.font] ?? FONTS[0];
  const tag = opts.showTag && (b.note || b.to)
    ? `<g class="tag" transform="translate(236 392) rotate(9)">
        <path d="M-56 -8 C -40 -20 -22 -20 0 -14" stroke="#e9dccb" stroke-width="1" fill="none"/>
        <path d="M0 -20 h70 a6 6 0 0 1 6 6 v36 a6 6 0 0 1 -6 6 h-70 l-12 -24 z" fill="#fbf5ea" stroke="#e2d3bd"/>
        <circle cx="2" cy="4" r="3" fill="none" stroke="#c9b597"/>
        <text x="40" y="9" text-anchor="middle" font-family="${esc(font.css)}" font-size="16" fill="#5b4150">${esc(b.to ? 'for ' + Array.from(b.to).slice(0, 10).join('') : 'for you')}</text>
      </g>`
    : '';

  return `<svg class="${opts.className ?? 'bouquet'}" viewBox="0 0 ${STAGE.w} ${STAGE.h}" xmlns="http://www.w3.org/2000/svg">
    <defs>${FLOWER_DEFS}${ALL_WRAP_DEFS}</defs>
    <g class="b-all">
      <g class="b-back">${wrapBack(b.wrap)}</g>
      <g class="b-stems">${stems}</g>
      <g class="b-heads">${heads}</g>
      <g class="b-front">${wrapFront(b.wrap)}</g>
      <g class="b-ribbon">${ribbonSvg(b.ribbon)}</g>
      ${tag}
    </g>
  </svg>`;
}

/** Small preview of one flower for the shelf. */
export function flowerChip(id: string): string {
  const fl = FLOWER_MAP[id];
  return `<svg viewBox="-40 -44 80 96" xmlns="http://www.w3.org/2000/svg"><defs>${FLOWER_DEFS}</defs>
    <path d="M0 4 Q 3 30 0 52" stroke="${fl.stem}" stroke-width="2.4" fill="none"/>${headSvg(id)}</svg>`;
}

export { esc };
