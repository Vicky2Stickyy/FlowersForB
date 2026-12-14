// Original hand-built SVG flowers. Each head is drawn centered at (0,0), ~60 units wide.

export interface FlowerDef {
  id: string;
  name: string;
  stem: string;   // stem colour
  leaf: boolean;  // draw a leaf on the stem
  head: () => string;
}


const f = (n: number) => n.toFixed(1);

/** Ring of petals built from a path drawn pointing up (−y), rotated around the centre. */
function ring(n: number, petal: string, fill: string, offset = 0, extra = ''): string {
  let out = '';
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 360 + offset;
    out += `<path d="${petal}" fill="${fill}" transform="rotate(${f(a)})" ${extra}/>`;
  }
  return out;
}

/** Teardrop petal of length l and half-width w. */
const tear = (l: number, w: number, base = 0) =>
  `M0 ${-base} C ${w} ${-base - l * 0.25} ${w * 0.9} ${-base - l * 0.85} 0 ${-base - l} C ${-w * 0.9} ${-base - l * 0.85} ${-w} ${-base - l * 0.25} 0 ${-base} Z`;

/** Rounded petal with a soft notch at the tip. */
const notched = (l: number, w: number) =>
  `M0 0 C ${w} ${-l * 0.3} ${w} ${-l * 0.95} ${w * 0.35} ${-l} Q 0 ${-l * 0.9} ${-w * 0.35} ${-l} C ${-w} ${-l * 0.95} ${-w} ${-l * 0.3} 0 0 Z`;

function dots(n: number, r: number, spread: number, fill: string, seed: number): string {
  let out = '';
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996 + seed;
    const d = spread * Math.sqrt((i + 0.5) / n);
    out += `<circle cx="${f(Math.cos(a) * d)}" cy="${f(Math.sin(a) * d)}" r="${r}" fill="${fill}"/>`;
  }
  return out;
}

export const FLOWERS: FlowerDef[] = [
  {
    id: 'rose', name: 'Rose', stem: '#4f6b4a', leaf: true,
    head: () => {
      let out = `<circle r="27" fill="#b8475c"/>`;
      out += ring(5, tear(27, 17), '#cf5d72', 0);
      out += ring(5, tear(21, 14), '#dd7085', 36);
      out += ring(4, tear(14, 11), '#e88597', 15);
      out += `<path d="M-7 2 C -8 -8 6 -10 7 -2 C 8 5 -2 7 -3 1 C -3 -3 2 -3 2 0" fill="none" stroke="#a83a50" stroke-width="2" stroke-linecap="round"/>`;
      return out;
    },
  },
  {
    id: 'peony', name: 'Peony', stem: '#5a7350', leaf: true,
    head: () => {
      let out = `<circle r="32" fill="#efb3bf"/>`;
      out += ring(9, tear(32, 15), '#f4c3cc', 0);
      out += ring(8, tear(25, 13), '#f8d0d7', 20);
      out += ring(7, tear(17, 10), '#fbdde2', 8);
      out += ring(6, tear(10, 7), '#fde9ec', 30);
      out += dots(7, 1.3, 4, '#f2c36b', 1);
      return out;
    },
  },
  {
    id: 'tulip', name: 'Tulip', stem: '#58794b', leaf: true,
    head: () => `
      <path d="M-15 8 C -22 -6 -18 -24 -10 -30 C -6 -18 -2 -14 0 -12 C 2 -14 6 -18 10 -30 C 18 -24 22 -6 15 8 C 8 16 -8 16 -15 8 Z" fill="#e8705f"/>
      <path d="M-10 8 C -14 -8 -6 -26 0 -32 C 6 -26 14 -8 10 8 C 5 13 -5 13 -10 8 Z" fill="#f28c76"/>
      <path d="M-4 4 C -6 -10 -2 -22 0 -26" stroke="#fbb19d" stroke-width="2.5" fill="none" stroke-linecap="round" opacity=".7"/>`,
  },
  {
    id: 'daisy', name: 'Daisy', stem: '#61804f', leaf: false,
    head: () =>
      ring(16, tear(24, 5, 5), '#fbf7ef', 0, 'stroke="#e7ddd0" stroke-width=".6"') +
      `<circle r="8.5" fill="#f1b93c"/><circle r="8.5" fill="url(#ffbCenter)"/>` +
      dots(14, 0.9, 6, '#c98a1d', 0.4),
  },
  {
    id: 'lavender', name: 'Lavender', stem: '#7d8f6a', leaf: false,
    head: () => {
      let out = `<path d="M0 20 L0 -34" stroke="#7d8f6a" stroke-width="2"/>`;
      for (let i = 0; i < 9; i++) {
        const y = 16 - i * 6;
        const w = 5.5 - i * 0.35;
        out += `<ellipse cx="${-w * 0.6}" cy="${y}" rx="${f(w * 0.75)}" ry="${f(w * 0.55)}" fill="${i % 2 ? '#9a86c9' : '#8a74bd'}" transform="rotate(-25 ${-w * 0.6} ${y})"/>`;
        out += `<ellipse cx="${w * 0.6}" cy="${y - 3}" rx="${f(w * 0.75)}" ry="${f(w * 0.55)}" fill="${i % 2 ? '#a996d4' : '#9682c6'}" transform="rotate(25 ${w * 0.6} ${y - 3})"/>`;
      }
      return out;
    },
  },
  {
    id: 'eucalyptus', name: 'Eucalyptus', stem: '#7f9488', leaf: false,
    head: () => {
      let out = `<path d="M0 26 C 3 6 -3 -12 1 -36" stroke="#7f9488" stroke-width="2" fill="none"/>`;
      const leaves: [number, number, number][] = [[-9, 18, 9], [9, 8, 9.5], [-9, -2, 8.5], [8, -13, 8], [-7, -23, 7], [4, -32, 6]];
      leaves.forEach(([x, y, r], i) => {
        out += `<circle cx="${x}" cy="${y}" r="${r}" fill="${i % 2 ? '#9fb5a8' : '#8eaa9b'}"/>`;
        out += `<circle cx="${x - r * 0.3}" cy="${y - r * 0.3}" r="${f(r * 0.45)}" fill="#c4d4ca" opacity=".45"/>`;
      });
      return out;
    },
  },
  {
    id: 'ranunculus', name: 'Ranunculus', stem: '#567147', leaf: false,
    head: () => {
      const cols = ['#f08e5f', '#f39d6f', '#f6ad80', '#f8bc93', '#fac9a5', '#fcd7b9', '#fde3cc'];
      let out = '';
      cols.forEach((c, i) => {
        const r = 26 - i * 3.6;
        out += `<circle r="${f(r)}" fill="${c}" stroke="#e57f53" stroke-width=".7" stroke-opacity=".5"/>`;
      });
      out += `<circle r="2.6" fill="#7a9a54"/>`;
      return out;
    },
  },
  {
    id: 'cosmos', name: 'Cosmos', stem: '#5f8150', leaf: false,
    head: () =>
      ring(8, notched(27, 9), '#e48ab3', 0) +
      ring(8, `M0 -6 L0 -22`, 'none', 0, 'stroke="#cf6c9c" stroke-width="1" opacity=".6"') +
      `<circle r="7" fill="#f2c94c"/>` + dots(12, 1, 5, '#d39a22', 0.2),
  },
  {
    id: 'babysbreath', name: "Baby's breath", stem: '#8aa07a', leaf: false,
    head: () => {
      let out = '';
      const pts: [number, number][] = [[0, 0], [-16, -10], [15, -12], [-6, -24], [9, -26], [-22, 4], [21, 2], [-3, 14], [12, 12], [-14, 16], [2, -36], [-18, -26], [20, -24]];
      pts.forEach(([x, y]) => { out += `<path d="M0 30 Q ${x * 0.5} ${f(y * 0.3 + 15)} ${x} ${y}" stroke="#a9b99a" stroke-width=".8" fill="none"/>`; });
      pts.forEach(([x, y], i) => {
        out += `<circle cx="${x}" cy="${y}" r="${3 + (i % 3) * 0.6}" fill="#fffdf8"/>`;
        out += `<circle cx="${x + 2.4}" cy="${y + 1.6}" r="2.2" fill="#f3eee6"/>`;
      });
      return out;
    },
  },
  {
    id: 'anemone', name: 'Anemone', stem: '#4d6644', leaf: false,
    head: () =>
      ring(6, notched(28, 15), '#f7f2f0', 0, 'stroke="#e3d9db" stroke-width=".8"') +
      ring(6, notched(18, 9), '#ece1e8', 30, 'opacity=".5"') +
      `<circle r="9" fill="#262a45"/>` + dots(18, 1.1, 12, '#262a45', 0) + `<circle r="4" fill="#3d4470"/>`,
  },
  {
    id: 'sweetpea', name: 'Sweet pea', stem: '#6c8a57', leaf: false,
    head: () => `
      <path d="M0 6 C -26 4 -30 -26 -8 -28 C -2 -28 0 -22 0 -18 C 0 -22 2 -28 8 -28 C 30 -26 26 4 0 6 Z" fill="#c9a3d8"/>
      <path d="M0 6 C -14 2 -18 -14 -6 -16 C -2 -16 0 -12 0 -10 C 0 -12 2 -16 6 -16 C 18 -14 14 2 0 6 Z" fill="#dcbde6"/>
      <path d="M-3 10 C -6 2 -2 -4 0 -4 C 2 -4 6 2 3 10 Z" fill="#b48ac7"/>`,
  },
  {
    id: 'fern', name: 'Fern', stem: '#4d6e43', leaf: false,
    head: () => {
      let out = `<path d="M0 30 C 2 0 -2 -20 0 -40" stroke="#4d6e43" stroke-width="1.8" fill="none"/>`;
      for (let i = 0; i < 11; i++) {
        const y = 24 - i * 6;
        const l = 16 - Math.abs(i - 3) * 1.3;
        out += `<path d="M0 ${y} q ${f(-l * 0.6)} -3 ${f(-l)} ${-6}" stroke="#6b9459" stroke-width="3.2" stroke-linecap="round" fill="none"/>`;
        out += `<path d="M0 ${y} q ${f(l * 0.6)} -3 ${f(l)} ${-6}" stroke="#76a063" stroke-width="3.2" stroke-linecap="round" fill="none"/>`;
      }
      return out;
    },
  },
];

export const FLOWER_MAP: Record<string, FlowerDef> = Object.fromEntries(FLOWERS.map(fl => [fl.id, fl]));

/** Shared gradients referenced by heads; include once per SVG. */
export const FLOWER_DEFS = `
  <radialGradient id="ffbCenter" cx=".35" cy=".35" r=".7">
    <stop offset="0" stop-color="#fff3c4" stop-opacity=".8"/><stop offset="1" stop-color="#fff3c4" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="ffbShade" cx=".4" cy=".35" r=".75">
    <stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/>
    <stop offset="1" stop-color="#2a1830" stop-opacity=".22"/>
  </radialGradient>`;

/** A head with a soft light/shade overlay so flat shapes feel rounded. */
export function headSvg(id: string): string {
  const fl = FLOWER_MAP[id];
  if (!fl) return '';
  const shadeR: Record<string, number> = { rose: 26, peony: 31, ranunculus: 25.5 };
  const r = shadeR[id];
  return fl.head() + (r ? `<circle r="${r}" fill="url(#ffbShade)" pointer-events="none"/>` : '');
}


