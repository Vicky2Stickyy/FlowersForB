// Builds and animates a 3D bouquet from Bouquet state.
import * as THREE from 'three';
import { Bouquet, Stem } from '../state';
import { flowerGeometry, petalMaterial, leafGeometry, HEAD_META } from './flowers3d';
import { FONTS } from '../catalog';

const DEG = Math.PI / 180;
const UP = new THREE.Vector3(0, 1, 0);
export const BIND = new THREE.Vector3(0, -0.35, 0);
const HEAD_SCALE = 2.0;

const ease = (x: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
const back = (x: number) => { x = Math.min(1, Math.max(0, x)); const c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };

/** Where a stem's head sits and which way it faces. */
export function headPose(s: Stem): { pos: THREE.Vector3; dir: THREE.Vector3 } {
  const th = s.t * 50 * DEG, a = s.a * DEG;
  const L = 1.5 - s.t * 0.32 + s.h * 0.2;
  const dir = new THREE.Vector3(Math.sin(th) * Math.cos(a), Math.cos(th), Math.sin(th) * Math.sin(a));
  return { pos: BIND.clone().addScaledVector(dir, L), dir };
}

// ---------------------------------------------------------------------------
// Paper textures

function canvasTex(w: number, h: number, draw: (x: CanvasRenderingContext2D) => void, repeat = 3): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, 1);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function wrapMaterial(id: string): { outer: THREE.Material; liner: THREE.Material } {
  const side = THREE.DoubleSide;
  const liner = (c: string) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, side });
  switch (id) {
    case 'tissue':
      return {
        outer: new THREE.MeshPhysicalMaterial({ color: '#f6c9d0', roughness: 0.7, side, transparent: true, opacity: 0.86, sheen: 0.5, sheenColor: new THREE.Color('#fff') }),
        liner: new THREE.MeshStandardMaterial({ color: '#fff3f3', roughness: 0.8, side, transparent: true, opacity: 0.8 }),
      };
    case 'linen':
      return {
        outer: new THREE.MeshStandardMaterial({
          color: '#efe6d6', roughness: 0.95, side,
          map: canvasTex(256, 256, x => {
            x.fillStyle = '#fff'; x.fillRect(0, 0, 256, 256);
            x.strokeStyle = 'rgba(150,130,100,.28)'; x.lineWidth = 1;
            for (let i = 0; i < 256; i += 3) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 256); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(256, i); x.stroke(); }
          }, 8),
        }),
        liner: liner('#f8f2e7'),
      };
    case 'newsprint':
      return {
        outer: new THREE.MeshStandardMaterial({
          color: '#ece7dd', roughness: 0.92, side,
          map: canvasTex(512, 512, x => {
            x.fillStyle = '#fff'; x.fillRect(0, 0, 512, 512);
            x.fillStyle = 'rgba(40,36,30,.55)';
            for (let col = 0; col < 4; col++) for (let y = 30; y < 500; y += 11) {
              const w = 100 - Math.random() * (Math.random() < 0.12 ? 60 : 12);
              x.fillRect(12 + col * 125, y, w, 4);
            }
            x.font = 'bold 34px Georgia, serif'; x.fillStyle = 'rgba(30,26,20,.7)'; x.fillText('The Evening Bloom', 20, 22 + 8);
          }, 2),
        }),
        liner: liner('#f4d5db'),
      };
    case 'velvet':
      return {
        outer: new THREE.MeshPhysicalMaterial({ color: '#4b2d61', roughness: 0.9, side, sheen: 1, sheenRoughness: 0.35, sheenColor: new THREE.Color('#d6a6f0') }),
        liner: liner('#ead7ef'),
      };
    case 'sage':
      return {
        outer: new THREE.MeshStandardMaterial({ color: '#9cc287', roughness: 0.9, side }),
        liner: liner('#f4efe4'),
      };
    case 'gingham':
      return {
        outer: new THREE.MeshStandardMaterial({
          color: '#ffffff', roughness: 0.85, side,
          map: canvasTex(256, 256, x => {
            x.fillStyle = '#fff5f6'; x.fillRect(0, 0, 256, 256);
            x.fillStyle = 'rgba(232,120,150,.45)';
            for (let i = 0; i < 256; i += 32) { x.fillRect(i, 0, 16, 256); x.fillRect(0, i, 256, 16); }
          }, 10),
        }),
        liner: liner('#fff8f2'),
      };
    case 'foil':
      return {
        outer: new THREE.MeshPhysicalMaterial({
          color: '#f0c768', metalness: 0.45, roughness: 0.3, side, clearcoat: 0.8, emissive: '#7a4e14', emissiveIntensity: 0.55,
          bumpScale: 1.2,
          bumpMap: canvasTex(256, 256, x => {
            x.fillStyle = '#808080'; x.fillRect(0, 0, 256, 256);
            for (let i = 0; i < 260; i++) {
              x.strokeStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},.35)`;
              const px = Math.random() * 256, py = Math.random() * 256, a = Math.random() * 6.28, l = 10 + Math.random() * 40;
              x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke();
            }
          }, 3),
        }),
        liner: liner('#fbf1dd'),
      };
    case 'noir':
      return {
        outer: new THREE.MeshPhysicalMaterial({ color: '#141418', roughness: 0.75, side, sheen: 0.6, sheenColor: new THREE.Color('#6a6a80'), sheenRoughness: 0.5 }),
        liner: new THREE.MeshStandardMaterial({ color: '#d9b56a', metalness: 0.8, roughness: 0.35, side }),
      };
    case 'iridescent':
      return {
        outer: new THREE.MeshPhysicalMaterial({
          color: '#f4f0ff', roughness: 0.12, metalness: 0, side, transparent: true, opacity: 0.55,
          iridescence: 1, iridescenceIOR: 1.6, iridescenceThicknessRange: [200, 900], clearcoat: 1, depthWrite: false,
        }),
        liner: new THREE.MeshPhysicalMaterial({ color: '#ffe9f6', roughness: 0.4, side, transparent: true, opacity: 0.5, iridescence: 0.8, depthWrite: false }),
      };
    case 'burlap':
      return {
        outer: new THREE.MeshStandardMaterial({
          color: '#c2a473', roughness: 1, side,
          map: canvasTex(256, 256, x => {
            x.fillStyle = '#d8c09a'; x.fillRect(0, 0, 256, 256);
            for (let i = 0; i < 256; i += 6) {
              x.fillStyle = `rgba(120,90,50,${0.25 + Math.random() * 0.2})`; x.fillRect(i, 0, 3, 256);
              x.fillStyle = `rgba(90,65,35,${0.2 + Math.random() * 0.2})`; x.fillRect(0, i, 256, 3);
            }
          }, 6),
        }),
        liner: liner('#efe6d6'),
      };
    case 'moon': {
      const tex = canvasTex(512, 256, x => {
        x.fillStyle = '#1f2853'; x.fillRect(0, 0, 512, 256);
        for (let i = 0; i < 90; i++) {
          const px = Math.random() * 512, py = Math.random() * 256, r = Math.random() < 0.15 ? 2.4 : 1 + Math.random();
          x.fillStyle = Math.random() < 0.8 ? '#f3d98f' : '#ffffff';
          x.beginPath(); x.arc(px, py, r, 0, 6.28); x.fill();
        }
        x.fillStyle = '#f3d98f'; x.beginPath(); x.arc(380, 70, 16, 0, 6.28); x.fill();
        x.fillStyle = '#1f2853'; x.beginPath(); x.arc(388, 64, 15, 0, 6.28); x.fill();
      }, 3);
      return {
        outer: new THREE.MeshStandardMaterial({ color: '#ffffff', map: tex, emissive: '#ffe0a0', emissiveMap: tex, emissiveIntensity: 0.55, roughness: 0.6, side }),
        liner: liner('#c9d2ee'),
      };
    }
    default: // kraft
      return {
        outer: new THREE.MeshStandardMaterial({
          color: '#c69d72', roughness: 0.95, side,
          map: canvasTex(512, 256, x => {
            x.fillStyle = '#fff'; x.fillRect(0, 0, 512, 256);
            for (let i = 0; i < 900; i++) {
              x.strokeStyle = `rgba(${120 + Math.random() * 40},${80 + Math.random() * 30},40,${0.08 + Math.random() * 0.15})`;
              const px = Math.random() * 512, py = Math.random() * 256, l = 4 + Math.random() * 14, a = Math.random() * 6.28;
              x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke();
            }
          }),
        }),
        liner: liner('#efe2cc'),
      };
  }
}

/** A flared paper cone; the back rises higher than the front, with a crinkled rim. */
function paperGeometry(rTop: number, topLift: number, phase: number, th0 = 0, thLen = Math.PI * 2): THREE.BufferGeometry {
  const segU = 96, segV = 26;
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let j = 0; j <= segV; j++) {
    const v = j / segV;
    for (let i = 0; i <= segU; i++) {
      const th = th0 + (i / segU) * thLen;
      const top = 0.12 + topLift + 0.55 * (1 - Math.cos(th)) / 2 + 0.045 * Math.sin(th * 11 + phase);
      let r: number, y: number;
      if (v < 0.38) { const q = v / 0.38; r = 0.11 + (0.3 - 0.11) * q; y = -1.55 + (1.2) * q; }
      else {
        const s = (v - 0.38) / 0.62;
        r = 0.3 + (rTop - 0.3) * (1 - Math.pow(1 - s, 1.7));
        y = -0.35 + (top + 0.35) * s;
        r *= 1 + 0.055 * Math.pow(s, 1.5) * Math.sin(th * 9 + phase) + 0.02 * s * Math.sin(th * 23 + phase * 2);
      }
      pos.push(r * Math.sin(th), y, r * Math.cos(th));
      uv.push((th / (Math.PI * 2)), v);
    }
  }
  for (let j = 0; j < segV; j++) for (let i = 0; i < segU; i++) {
    const a = j * (segU + 1) + i, b = a + 1, c = a + segU + 1, d = c + 1;
    idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function ribbonGroup(color: string): THREE.Group {
  const mat = new THREE.MeshPhysicalMaterial({ color, roughness: 0.35, sheen: 1, sheenColor: new THREE.Color('#ffffff'), sheenRoughness: 0.3, side: THREE.DoubleSide });
  const g = new THREE.Group();
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.318, 0.31, 0.075, 48, 1, true), mat);
  band.position.copy(BIND);
  g.add(band);
  const bow = new THREE.Group();
  bow.position.set(0, BIND.y + 0.01, 0.33);
  bow.scale.setScalar(1.35);
  for (const sgn of [-1, 1]) {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.024, 10, 32), mat);
    loop.scale.set(1, 0.58, 0.45);
    loop.position.set(sgn * 0.1, 0.02, 0.01);
    loop.rotation.z = sgn * 0.35;
    loop.rotation.y = sgn * -0.35;
    bow.add(loop);
    const tailShape = new THREE.Shape();
    tailShape.moveTo(-0.03, 0); tailShape.lineTo(0.03, 0); tailShape.lineTo(0.04, -0.42); tailShape.lineTo(0, -0.38); tailShape.lineTo(-0.035, -0.44); tailShape.closePath();
    const tg = new THREE.ShapeGeometry(tailShape, 4);
    const tp = tg.attributes.position;
    for (let i = 0; i < tp.count; i++) tp.setZ(i, 0.06 * Math.sin(tp.getY(i) * 9) + tp.getY(i) * -0.15);
    tg.computeVertexNormals();
    const tail = new THREE.Mesh(tg, mat);
    tail.rotation.z = sgn * 0.32;
    tail.position.set(sgn * 0.02, -0.01, 0.02);
    bow.add(tail);
  }
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.042, 16, 12), mat);
  knot.scale.set(1, 0.85, 0.7);
  bow.add(knot);
  g.add(bow);
  return g;
}

function tagTexture(b: Bouquet): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = 512; c.height = 300;
  const x = c.getContext('2d')!;
  x.fillStyle = '#fbf4e8';
  x.beginPath();
  x.moveTo(90, 20); x.lineTo(480, 20); x.quadraticCurveTo(500, 20, 500, 40); x.lineTo(500, 260); x.quadraticCurveTo(500, 280, 480, 280);
  x.lineTo(90, 280); x.lineTo(12, 150); x.closePath(); x.fill();
  x.strokeStyle = '#d9c6a8'; x.lineWidth = 4; x.stroke();
  x.beginPath(); x.arc(70, 150, 14, 0, 6.28); x.strokeStyle = '#b99f7a'; x.lineWidth = 5; x.stroke();
  const name = b.to ? Array.from(b.to).slice(0, 14).join('') : 'you';
  x.fillStyle = '#5a3c4c'; x.textAlign = 'center'; x.textBaseline = 'middle';
  const font = (FONTS[b.font] ?? FONTS[0]).css;
  x.font = `68px ${font}`;
  x.fillText('for ' + name, 295, 150, 380);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ---------------------------------------------------------------------------

interface HeadState {
  f: string;
  mesh: THREE.Mesh;
  stem: THREE.Mesh;
  leaf: THREE.Mesh | null;
  pos: THREE.Vector3;
  dir: THREE.Vector3;
  target: THREE.Vector3;
  targetDir: THREE.Vector3;
  scale: number;
  targetScale: number;
  delay: number;
  phase: number;
  stemDirty: boolean;
}

export class Bouquet3D {
  group = new THREE.Group();
  private heads: HeadState[] = [];
  private headsGroup = new THREE.Group();
  private stemsGroup = new THREE.Group();
  private paperGroup = new THREE.Group();
  private ribbon: THREE.Group | null = null;
  private tag: THREE.Group | null = null;
  private halo: THREE.Sprite;
  private stemMats = new Map<string, THREE.MeshStandardMaterial>();
  private cur: { wrap?: string; ribbon?: string; tagKey?: string } = {};
  private openT = Infinity;
  private pulse = 0;
  selected: number | undefined;

  constructor(glow: THREE.Texture) {
    this.group.add(this.stemsGroup, this.headsGroup, this.paperGroup);
    this.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: '#ffe6c8', transparent: true, opacity: 0.32, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.halo.visible = false;
    this.group.add(this.halo);
  }

  private stemMat(c: string) {
    let m = this.stemMats.get(c);
    if (!m) { m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 }); this.stemMats.set(c, m); }
    return m;
  }

  set(b: Bouquet): void {
    // --- heads: reuse by index when the flower type matches, so edits animate smoothly
    b.stems.forEach((s, i) => {
      const { pos, dir } = headPose(s);
      const scale = s.s * HEAD_SCALE * (HEAD_META[s.f]?.size ?? 1);
      let h = this.heads[i];
      if (h && h.f !== s.f) { this.disposeHead(h); h = undefined as any; }
      if (!h) {
        const mesh = new THREE.Mesh(flowerGeometry(s.f), petalMaterial());
        mesh.castShadow = false;
        mesh.userData.index = i;
        const meta = HEAD_META[s.f];
        const stem = new THREE.Mesh(new THREE.BufferGeometry(), this.stemMat(meta?.stem ?? '#4a6a3c'));
        const leaf = meta?.leaf ? new THREE.Mesh(leafGeometry(), petalMaterial()) : null;
        this.headsGroup.add(mesh); this.stemsGroup.add(stem); if (leaf) this.stemsGroup.add(leaf);
        const start = BIND.clone().addScaledVector(dir, 0.6);
        h = { f: s.f, mesh, stem, leaf, pos: start, dir: dir.clone(), target: pos, targetDir: dir, scale: 0, targetScale: scale, delay: 0, phase: Math.random() * 10, stemDirty: true };
        this.heads[i] = h;
      }
      h.mesh.userData.index = i;
      h.target = pos; h.targetDir = dir; h.targetScale = scale;
    });
    for (let i = b.stems.length; i < this.heads.length; i++) this.disposeHead(this.heads[i]);
    this.heads.length = b.stems.length;

    // --- paper
    if (this.cur.wrap !== b.wrap) {
      this.paperGroup.clear();
      const m = wrapMaterial(b.wrap);
      const liner = new THREE.Mesh(paperGeometry(0.9, 0.14, 2.1), m.liner);
      const outer = new THREE.Mesh(paperGeometry(0.96, 0, 0), m.outer);
      const flap = new THREE.Mesh(paperGeometry(1.0, -0.1, 4, -0.9, 1.7), m.outer);
      flap.scale.set(1.03, 1, 1.03);
      this.paperGroup.add(liner, outer, flap);
      this.cur.wrap = b.wrap;
      this.pulse = 1;
    }
    // --- ribbon
    if (this.cur.ribbon !== b.ribbon) {
      if (this.ribbon) this.group.remove(this.ribbon);
      const colors: Record<string, string> = { blush: '#f2a0b0', cream: '#f4e8d6', sage: '#9cb791', wine: '#8a2440', sky: '#9fc2e6', gold: '#e2bb68' };
      this.ribbon = ribbonGroup(colors[b.ribbon] ?? colors.blush);
      this.group.add(this.ribbon);
      this.cur.ribbon = b.ribbon;
      this.pulse = 1;
    }
    // --- tag
    const tagKey = `${b.to}|${b.font}|${b.note ? 1 : 0}`;
    if (this.cur.tagKey !== tagKey) {
      if (this.tag) this.group.remove(this.tag);
      this.tag = null;
      if (b.to || b.note) {
        const tg = new THREE.Group();
        const card = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.235), new THREE.MeshStandardMaterial({ map: tagTexture(b), roughness: 0.9, side: THREE.DoubleSide, transparent: true }));
        card.position.set(0.17, -0.06, 0);
        tg.add(card);
        const string = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.2, 4), new THREE.MeshBasicMaterial({ color: '#d8c6a6' }));
        string.position.set(0.02, 0.06, 0); string.rotation.z = 0.9;
        tg.add(string);
        tg.position.set(0.1, BIND.y - 0.18, 0.42);
        tg.scale.setScalar(1.5);
        tg.rotation.set(-0.1, 0.25, -0.25);
        this.tag = tg;
        this.group.add(tg);
        // redraw once handwriting fonts arrive
        const font = (FONTS[b.font] ?? FONTS[0]).css.split(',')[0];
        document.fonts?.load(`68px ${font}`).then(() => {
          if (this.tag === tg) { (card.material as THREE.MeshStandardMaterial).map = tagTexture(b); (card.material as THREE.MeshStandardMaterial).needsUpdate = true; }
        }).catch(() => {});
      }
      this.cur.tagKey = tagKey;
    }
  }

  private disposeHead(h: HeadState | undefined) {
    if (!h) return;
    this.headsGroup.remove(h.mesh);
    this.stemsGroup.remove(h.stem);
    if (h.leaf) this.stemsGroup.remove(h.leaf);
    h.stem.geometry.dispose();
  }

  /** Recreate the whole bouquet growing from nothing (for the gift reveal). */
  playOpening(): void {
    this.openT = 0;
    this.heads.forEach((h, i) => { h.scale = 0; h.delay = 0.9 + i * 0.09; h.pos.copy(BIND).addScaledVector(h.targetDir, 0.5); h.stemDirty = true; });
  }

  pick(ray: THREE.Raycaster): number | undefined {
    const hits = ray.intersectObjects(this.headsGroup.children, false);
    return hits.length ? (hits[0].object.userData.index as number) : undefined;
  }

  headWorldPosition(i: number): THREE.Vector3 | null {
    const h = this.heads[i];
    return h ? h.mesh.getWorldPosition(new THREE.Vector3()) : null;
  }

  update(t: number, dt: number): void {
    const k = 1 - Math.exp(-dt * 7);
    if (this.openT !== Infinity) this.openT += dt;
    const ot = this.openT;
    const paperK = ot === Infinity ? 1 : back(ease((ot - 0.1) / 1.1));
    this.paperGroup.scale.set(0.6 + 0.4 * paperK, Math.max(0.001, paperK), 0.6 + 0.4 * paperK);
    this.paperGroup.visible = paperK > 0.002;
    if (this.ribbon) { const rk = ot === Infinity ? 1 : back((ot - 2.0) / 0.7); this.ribbon.scale.setScalar(Math.max(0.001, rk)); }
    if (this.tag) {
      const tk = ot === Infinity ? 1 : ease((ot - 2.5) / 0.8);
      this.tag.scale.setScalar(Math.max(0.001, tk) * 1.5);
      this.tag.rotation.z = -0.25 + Math.sin(t * 1.3) * 0.06;
    }
    this.pulse = Math.max(0, this.pulse - dt * 2.5);
    const pulseS = 1 + Math.sin(this.pulse * Math.PI) * 0.04;
    this.paperGroup.scale.multiplyScalar(pulseS);

    for (const h of this.heads) {
      if (h.delay > 0) {
        h.delay -= dt;
        h.mesh.visible = false; h.stem.visible = false; if (h.leaf) h.leaf.visible = false;
        continue;
      }
      if (h.leaf) h.leaf.visible = true;
      const before = h.pos.clone();
      h.pos.lerp(h.target, k);
      h.dir.lerp(h.targetDir, k).normalize();
      const growK = ot === Infinity ? k : 1 - Math.exp(-dt * 4);
      h.scale += (h.targetScale - h.scale) * growK;
      if (before.distanceToSquared(h.pos) > 1e-8) h.stemDirty = true;

      // face outward along the stem, with a slow breeze sway
      const lean = h.dir.clone(); lean.y *= 0.85; lean.normalize();
      h.mesh.position.copy(h.pos);
      h.mesh.quaternion.setFromUnitVectors(UP, lean);
      h.mesh.rotateY(h.phase);
      h.mesh.rotateX(Math.sin(t * 0.9 + h.phase) * 0.05);
      h.mesh.rotateZ(Math.cos(t * 0.7 + h.phase * 1.3) * 0.05);
      h.mesh.scale.setScalar(Math.max(0.001, h.scale));
      h.mesh.visible = h.scale > 0.01;

      if (h.stemDirty) { this.buildStem(h); h.stemDirty = false; }
    }

    // selection glow
    if (this.selected !== undefined && this.heads[this.selected]) {
      const h = this.heads[this.selected];
      this.halo.visible = true;
      this.halo.position.copy(h.pos).addScaledVector(h.dir, 0.08);
      this.halo.scale.setScalar((0.75 + 0.08 * Math.sin(t * 4)) * h.scale);
    } else this.halo.visible = false;

    this.group.rotation.z = Math.sin(t * 0.35) * 0.012;
    this.group.position.y = Math.sin(t * 0.5) * 0.02;
  }

  private buildStem(h: HeadState) {
    const spread = new THREE.Vector3(h.dir.x, 0, h.dir.z).multiplyScalar(0.05);
    const top = h.pos.clone().addScaledVector(h.dir, -0.02);
    const mid = BIND.clone().addScaledVector(h.dir, h.pos.distanceTo(BIND) * 0.5);
    mid.x *= 0.85; mid.z *= 0.85;
    const bind = BIND.clone().add(spread);
    const end = new THREE.Vector3(spread.x * 1.6, -1.7, spread.z * 1.6);
    const curve = new THREE.CatmullRomCurve3([top, mid, bind, end]);
    h.stem.geometry.dispose();
    h.stem.geometry = new THREE.TubeGeometry(curve, 20, 0.014, 5, false);
    h.stem.visible = h.scale > 0.01 || h.pos.distanceTo(BIND) > 0.7;
    if (h.leaf) {
      const p = curve.getPointAt(0.3);
      const tan = curve.getTangentAt(0.3).negate();
      const out = new THREE.Vector3(h.dir.x, 0.6, h.dir.z).normalize();
      h.leaf.position.copy(p);
      h.leaf.quaternion.setFromUnitVectors(UP, out.lerp(tan, 0.3).normalize());
      h.leaf.scale.setScalar(Math.max(0.001, Math.min(1, h.scale)) * 1.3);
    }
  }
}
