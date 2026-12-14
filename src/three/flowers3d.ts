// Procedural 3D flowers. Every head is built in a local frame whose +Y axis
// points out along the stem; each flower type is merged into one geometry
// with vertex colours and cached, so a whole bouquet stays cheap to draw.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const C = (hex: string) => new THREE.Color(hex);
const DEG = Math.PI / 180;

interface PetalOpts {
  L: number;          // length
  W: number;          // max half-width
  cup?: number;       // edges curl inward (towards the flower's centre)
  curl?: number;      // tip bends outward (+) or inward (−)
  ruffle?: number;    // wavy edge amount
  notch?: number;     // notch depth at the tip (0..1)
  round?: number;     // tip roundness: lower = pointier
  widest?: number;    // where along the petal it's widest (0..1)
  base: THREE.Color;
  tip: THREE.Color;
  edge?: THREE.Color; // optional edge tint
  segU?: number;
  segV?: number;
}

/** A single curved petal lying along +Y with its inner face towards −Z. */
export function petal(o: PetalOpts): THREE.BufferGeometry {
  const segU = o.segU ?? 6, segV = o.segV ?? 8;
  const cup = o.cup ?? 0.6, curl = o.curl ?? 0, ruffle = o.ruffle ?? 0, notch = o.notch ?? 0;
  const roundness = o.round ?? 0.6, widest = o.widest ?? 0.55;
  const pos: number[] = [], col: number[] = [], idx: number[] = [];
  const c = new THREE.Color();
  const k = Math.log(0.5) / Math.log(widest);

  for (let j = 0; j <= segV; j++) {
    const v = j / segV;
    const w = o.W * Math.pow(Math.sin(Math.PI * Math.pow(v, k)), roundness) + o.W * 0.04;
    for (let i = 0; i <= segU; i++) {
      const u = (i / segU) * 2 - 1;
      const x = u * w;
      let y = o.L * v;
      if (notch) y -= notch * o.L * 0.18 * Math.pow(1 - Math.abs(u), 2) * Math.pow(v, 6);
      let z = -cup * u * u * w * 0.8 + curl * o.L * v * v;
      if (ruffle) z += ruffle * o.L * 0.06 * Math.sin(u * 7 + v * 5) * v * v;
      pos.push(x, y, z);
      c.copy(o.base).lerp(o.tip, Math.pow(v, 0.7));
      if (o.edge) c.lerp(o.edge, Math.pow(Math.abs(u), 3) * v * 0.6);
      const shade = 0.82 + 0.18 * (1 - Math.abs(u) * 0.5) * Math.min(1, v * 3);
      col.push(c.r * shade, c.g * shade, c.b * shade);
    }
  }
  for (let j = 0; j < segV; j++)
    for (let i = 0; i < segU; i++) {
      const a = j * (segU + 1) + i, b = a + 1, d = a + segU + 1, e = d + 1;
      idx.push(a, d, b, b, d, e);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Tilt a petal outward by `open`, push it out by `r0`, then spin it to `phi` around the head. */
function place(g: THREE.BufferGeometry, phi: number, open: number, r0 = 0, lift = 0): THREE.BufferGeometry {
  g.rotateX(open);
  g.translate(0, lift, r0);
  g.rotateY(phi);
  return g;
}

function colored(g: THREE.BufferGeometry, hex: string | THREE.Color): THREE.BufferGeometry {
  const col = typeof hex === 'string' ? C(hex) : hex;
  const n = g.attributes.position.count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { arr[i * 3] = col.r; arr[i * 3 + 1] = col.g; arr[i * 3 + 2] = col.b; }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
}

/** Strip to position/normal/color/index so everything merges cleanly. */
function clean(g: THREE.BufferGeometry): THREE.BufferGeometry {
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k);
  if (!g.attributes.normal) g.computeVertexNormals();
  return g;
}

const sphere = (r: number, hex: string, d = 1) => colored(new THREE.IcosahedronGeometry(r, d), hex);

function rng(seed: number) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

// ---------------------------------------------------------------------------
// Recipes

function rose(): THREE.BufferGeometry[] {
  const parts: THREE.BufferGeometry[] = [];
  const N = 22;
  for (let k = 0; k < N; k++) {
    const p = k / (N - 1);
    parts.push(place(petal({
      L: 0.09 + p * 0.15, W: 0.07 + p * 0.1, cup: 1.1 - p * 0.55, curl: p * p * 0.22, round: 0.55, widest: 0.62,
      base: C('#7d1430'), tip: C(p < 0.4 ? '#b8243f' : '#d63d58'), edge: C('#f07a8c'),
    }), k * 137.5 * DEG, (6 + p * 62) * DEG, 0.008 + p * 0.03, -p * 0.05));
  }
  parts.push(place(colored(new THREE.ConeGeometry(0.075, 0.09, 10, 1, true), '#4f6b3a'), 0, Math.PI, 0, -0.02));
  return parts;
}

function peony(): THREE.BufferGeometry[] {
  const parts: THREE.BufferGeometry[] = [];
  const N = 46;
  for (let k = 0; k < N; k++) {
    const p = k / (N - 1);
    parts.push(place(petal({
      L: 0.1 + p * 0.16, W: 0.09 + p * 0.09, cup: 0.9 - p * 0.3, curl: p * 0.12, ruffle: 1.2, round: 0.45, widest: 0.7, notch: 0.4,
      base: C('#e58fa3'), tip: C(p < 0.5 ? '#fbd9e0' : '#f6bfcb'), edge: C('#fff1f3'),
    }), k * 137.5 * DEG, (14 + p * 66) * DEG, 0.01 + p * 0.04, -p * 0.06));
  }
  for (let i = 0; i < 10; i++) {
    const g = sphere(0.012, '#f2c25c', 0); g.translate(Math.cos(i) * 0.03, 0.05, Math.sin(i) * 0.03); parts.push(g);
  }
  return parts;
}

function tulip(): THREE.BufferGeometry[] {
  const parts: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 6; k++) {
    const inner = k >= 3;
    parts.push(place(petal({
      L: 0.3, W: 0.12, cup: 1.3, curl: -0.04, round: 0.75, widest: 0.6,
      base: C('#f2c14e'), tip: C(inner ? '#ff7b6b' : '#ec5a4e'), edge: C('#ffad8f'),
    }), (k * 120 + (inner ? 60 : 0)) * DEG, (inner ? 9 : 15) * DEG, inner ? 0.025 : 0.04, -0.03));
  }
  return parts;
}

function daisyLike(n: number, petalOpts: Omit<PetalOpts, 'base' | 'tip'> & { base: string; tip: string }, open: number, center: string, centerR: number, dots?: string): THREE.BufferGeometry[] {
  const parts: THREE.BufferGeometry[] = [];
  for (let k = 0; k < n; k++) {
    parts.push(place(petal({ ...petalOpts, base: C(petalOpts.base), tip: C(petalOpts.tip) }),
      (k * 360 / n + (k % 2) * 4) * DEG, (open + (k % 2) * 5) * DEG, centerR * 0.55, (k % 2) * 0.005));
  }
  const ctr = colored(new THREE.SphereGeometry(centerR, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), center);
  ctr.scale(1, 0.55, 1); parts.push(ctr);
  if (dots) {
    for (let i = 0; i < 26; i++) {
      const a = i * 2.39996, d = centerR * 0.85 * Math.sqrt((i + 0.5) / 26);
      const g = sphere(centerR * 0.09, dots, 0);
      g.translate(Math.cos(a) * d, centerR * 0.55 * Math.sqrt(1 - (d / centerR) ** 2) + 0.003, Math.sin(a) * d);
      parts.push(g);
    }
  }
  return parts;
}

const daisy = () => daisyLike(22, { L: 0.2, W: 0.028, cup: 0.4, curl: 0.06, round: 0.7, widest: 0.6, base: '#e7e3d6', tip: '#ffffff' }, 82, '#f1b52e', 0.06, '#c9861a');
const cosmos = () => daisyLike(8, { L: 0.24, W: 0.085, cup: 0.25, curl: 0.05, notch: 1, round: 0.4, widest: 0.75, base: '#c2457c', tip: '#f39bc3', edge: C('#ffd0e4') }, 76, '#f5c84a', 0.045, '#d69a1e');

function anemone(): THREE.BufferGeometry[] {
  const parts = daisyLike(6, { L: 0.22, W: 0.13, cup: 0.7, curl: 0.04, round: 0.45, widest: 0.62, base: '#e9e2ea', tip: '#ffffff', edge: C('#f3ecf6') }, 66, '#20243e', 0.055);
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    const g = sphere(0.008, '#141528', 0);
    g.translate(Math.cos(a) * 0.07, 0.035, Math.sin(a) * 0.07); parts.push(g);
  }
  return parts;
}

function ranunculus(): THREE.BufferGeometry[] {
  const parts: THREE.BufferGeometry[] = [];
  const N = 60;
  for (let k = 0; k < N; k++) {
    const p = k / (N - 1);
    parts.push(place(petal({
      L: 0.05 + p * 0.13, W: 0.06 + p * 0.08, cup: 1.4, curl: -0.02, round: 0.4, widest: 0.7, segU: 5, segV: 5,
      base: C('#e0683b'), tip: C(p < 0.3 ? '#9fbf63' : p < 0.6 ? '#f7a06c' : '#fbc29a'), edge: C('#ffe0c8'),
    }), k * 137.5 * DEG, (8 + p * 70) * DEG, 0.005 + p * 0.02, -p * 0.06));
  }
  return parts;
}

function sweetpea(): THREE.BufferGeometry[] {
  const pal = { base: C('#a37fc2'), tip: C('#e5c9f2'), edge: C('#f7ecfb') };
  return [
    place(petal({ L: 0.22, W: 0.17, cup: -0.3, curl: 0.12, ruffle: 2, round: 0.35, widest: 0.7, ...pal }), 0, 22 * DEG, 0, 0),
    place(petal({ L: 0.14, W: 0.08, cup: 0.8, curl: 0.05, ruffle: 1.5, round: 0.45, ...pal }), 70 * DEG, 52 * DEG, 0.03, 0),
    place(petal({ L: 0.14, W: 0.08, cup: 0.8, curl: 0.05, ruffle: 1.5, round: 0.45, ...pal }), -70 * DEG, 52 * DEG, 0.03, 0),
    place(petal({ L: 0.1, W: 0.05, cup: 1.3, curl: 0, round: 0.6, base: C('#8f6aad'), tip: C('#c8a6dc') }), 180 * DEG, 40 * DEG, 0.02, 0),
  ];
}

function lavender(): THREE.BufferGeometry[] {
  const parts: THREE.BufferGeometry[] = [];
  const r = rng(7);
  const stalk = colored(new THREE.CylinderGeometry(0.006, 0.008, 0.5, 5), '#6f8a5f'); stalk.translate(0, 0.25, 0); parts.push(stalk);
  for (let w = 0; w < 14; w++) {
    const y = 0.12 + w * 0.028;
    const n = 6;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + w * 0.5;
      const rad = 0.022 - w * 0.0008;
      const g = colored(new THREE.IcosahedronGeometry(0.011 + r() * 0.004, 0), r() < 0.5 ? '#8a6fc4' : '#a68ad6');
      g.scale(1, 1.4, 1);
      g.translate(Math.cos(a) * rad, y, Math.sin(a) * rad);
      parts.push(g);
    }
  }
  return parts;
}

function eucalyptus(): THREE.BufferGeometry[] {
  const parts: THREE.BufferGeometry[] = [];
  const stalk = colored(new THREE.CylinderGeometry(0.005, 0.007, 0.62, 5), '#7d8f86'); stalk.translate(0, 0.31, 0); parts.push(stalk);
  for (let i = 0; i < 9; i++) {
    const y = 0.06 + i * 0.065;
    const rad = 0.075 - i * 0.004;
    const leaf = new THREE.CircleGeometry(rad, 14);
    const pos = leaf.attributes.position;
    for (let v = 0; v < pos.count; v++) { const x = pos.getX(v), yy = pos.getY(v); pos.setZ(v, -(x * x + yy * yy) * 2.2); }
    leaf.computeVertexNormals();
    colored(leaf, i % 2 ? '#93ad9f' : '#a9c0b3');
    leaf.translate(0, 0, rad * 0.9);
    leaf.rotateX(-0.2);
    leaf.rotateY((i % 2 ? 0 : Math.PI) + i * 0.35);
    leaf.translate(0, y, 0);
    parts.push(leaf);
  }
  return parts;
}

function babysbreath(): THREE.BufferGeometry[] {
  const parts: THREE.BufferGeometry[] = [];
  const r = rng(11);
  for (let b = 0; b < 26; b++) {
    const a = r() * Math.PI * 2, el = r() * 0.9;
    const len = 0.18 + r() * 0.16;
    const end = new THREE.Vector3(Math.sin(el) * Math.cos(a) * len, Math.cos(el) * len, Math.sin(el) * Math.sin(a) * len);
    const twig = colored(new THREE.CylinderGeometry(0.0025, 0.0035, len, 3), '#9fb08f');
    twig.translate(0, len / 2, 0);
    twig.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), end.clone().normalize()));
    parts.push(twig);
    for (let k = 0; k < 3; k++) {
      const g = sphere(0.013 + r() * 0.008, r() < 0.7 ? '#fffdf6' : '#f3ece2', 1);
      g.translate(end.x + (r() - 0.5) * 0.04, end.y + (r() - 0.5) * 0.04, end.z + (r() - 0.5) * 0.04);
      parts.push(g);
    }
  }
  return parts;
}

function fern(): THREE.BufferGeometry[] {
  const parts: THREE.BufferGeometry[] = [];
  const L = 0.75;
  const bend = (y: number) => -0.25 * (y / L) ** 2; // arches backwards
  const rach = colored(new THREE.CylinderGeometry(0.004, 0.007, L, 4, 8), '#4e7140');
  rach.translate(0, L / 2, 0);
  const rp = rach.attributes.position;
  for (let i = 0; i < rp.count; i++) rp.setZ(i, rp.getZ(i) + bend(rp.getY(i)));
  parts.push(rach);
  for (let i = 0; i < 16; i++) {
    const y = 0.08 + i * 0.042;
    const size = 0.13 * Math.sin(Math.PI * (0.15 + 0.85 * (1 - i / 16)) ** 1.1) + 0.02;
    for (const side of [-1, 1]) {
      const g = petal({ L: size, W: size * 0.22, cup: 0.3, curl: 0.05, round: 0.8, base: C('#3f6a36'), tip: C('#7fae64'), segU: 2, segV: 4 });
      g.rotateZ(side * (70 - i * 1.5) * DEG);
      g.rotateX(-0.25);
      g.translate(0, y, bend(y));
      parts.push(g);
    }
  }
  return parts;
}

const RECIPES: Record<string, () => THREE.BufferGeometry[]> = {
  rose, peony, tulip, daisy, lavender, eucalyptus, ranunculus, cosmos, babysbreath, anemone, sweetpea, fern,
};

/** How far each head should sit beyond the stem tip, and the stem's colour. */
export const HEAD_META: Record<string, { stem: string; size: number; leaf: boolean }> = {
  rose: { stem: '#3f5f35', size: 1, leaf: true },
  peony: { stem: '#4a6a3c', size: 0.85, leaf: true },
  tulip: { stem: '#557a43', size: 1, leaf: true },
  daisy: { stem: '#5b7d48', size: 1, leaf: false },
  lavender: { stem: '#6f8a5f', size: 1, leaf: false },
  eucalyptus: { stem: '#7d8f86', size: 1, leaf: false },
  ranunculus: { stem: '#4a6a3c', size: 1, leaf: false },
  cosmos: { stem: '#5b7d48', size: 1, leaf: false },
  babysbreath: { stem: '#8aa07a', size: 1, leaf: false },
  anemone: { stem: '#3d5636', size: 1, leaf: false },
  sweetpea: { stem: '#64874f', size: 1, leaf: true },
  fern: { stem: '#4e7140', size: 1, leaf: false },
};

const cache = new Map<string, THREE.BufferGeometry>();

export function flowerGeometry(id: string): THREE.BufferGeometry {
  let g = cache.get(id);
  if (!g) {
    const parts = (RECIPES[id] ?? RECIPES.rose)().map(p => clean(p.index ? p.toNonIndexed() : p));
    g = mergeGeometries(parts, false)!;
    g.computeBoundingSphere();
    cache.set(id, g);
  }
  return g;
}

let petalMat: THREE.MeshPhysicalMaterial | null = null;
export function petalMaterial(): THREE.MeshPhysicalMaterial {
  if (!petalMat) {
    petalMat = new THREE.MeshPhysicalMaterial({
      vertexColors: true, side: THREE.DoubleSide, roughness: 0.55, metalness: 0,
      sheen: 0.6, sheenRoughness: 0.5, sheenColor: new THREE.Color('#fff1f4'),
    });
  }
  return petalMat;
}

/** Leaf for the stems (shared geometry). */
let leafGeo: THREE.BufferGeometry | null = null;
export function leafGeometry(): THREE.BufferGeometry {
  if (!leafGeo) {
    leafGeo = clean(petal({ L: 0.2, W: 0.045, cup: 0.5, curl: 0.12, round: 0.7, base: C('#3c6032'), tip: C('#6e9a57'), segU: 3, segV: 5 }).toNonIndexed());
  }
  return leafGeo;
}
