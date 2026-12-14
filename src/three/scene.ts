// Owns the WebGL renderer, camera, orbit controls, bloom and the render loop.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { NightSky } from './sky';
import { Bouquet3D } from './bouquet3d';
import { flowerGeometry, petalMaterial } from './flowers3d';
import { Bouquet } from '../state';

const FOV = 34;
const TARGET = new THREE.Vector3(0, -0.02, 0);
const OBJ_W = 2.8, OBJ_H = 3.55;

function addLights(scene: THREE.Scene) {
  scene.add(new THREE.HemisphereLight('#8d9cff', '#2a1a36', 1.0));
  const moon = new THREE.DirectionalLight('#d4dcff', 2.3); moon.position.set(-4, 6, 3); scene.add(moon);
  const warm = new THREE.PointLight('#ffb27e', 9, 14, 1.5); warm.position.set(2.4, 0.5, 3.2); scene.add(warm);
  const rim = new THREE.DirectionalLight('#8fa6ff', 1.6); rim.position.set(0, 3, -5); scene.add(rim);
  scene.add(new THREE.AmbientLight('#4a3b66', 0.5));
}

export class Stage {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(FOV, 1, 0.05, 300);
  controls: OrbitControls;
  sky = new NightSky();
  bouquet: Bouquet3D;
  onPick: ((i: number | undefined) => void) | null = null;

  private composer: EffectComposer;
  private bloom: UnrealBloomPass;
  private clock = new THREE.Timer();
  private insets = { top: 70, bottom: 0 };
  private insetTarget = { top: 70, bottom: 0 };
  private distTarget: number | null = null;
  private fly: { t: number; from: THREE.Vector3; dur: number } | null = null;
  private idleTimer: number | undefined;
  private autoRotate = true;

  constructor(private canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene.background = new THREE.Color('#05060f');
    this.scene.fog = new THREE.FogExp2('#0a0818', 0.018);
    addLights(this.scene);
    this.scene.add(this.sky.group);
    this.bouquet = new Bouquet3D(this.sky.glowTexture);
    this.scene.add(this.bouquet.group);

    this.camera.position.set(0, 0.55, 8);
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.target.copy(TARGET);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.enablePan = false;
    this.controls.rotateSpeed = 0.7;
    this.controls.minPolarAngle = 0.25;
    this.controls.maxPolarAngle = 1.92;
    this.controls.autoRotate = true;
    this.controls.autoRotateSpeed = 0.55;
    this.controls.addEventListener('start', () => {
      this.distTarget = null;
      this.controls.autoRotate = false;
      clearTimeout(this.idleTimer);
    });
    this.controls.addEventListener('end', () => {
      clearTimeout(this.idleTimer);
      this.idleTimer = window.setTimeout(() => { this.controls.autoRotate = this.autoRotate; }, 4500);
    });

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.8, 0.55, 0.78);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());

    this.setupPicking();
    addEventListener('resize', () => this.resize());
    this.resize();
    this.renderer.setAnimationLoop(() => this.tick());
  }

  setBouquet(b: Bouquet) { this.bouquet.set(b); }
  setAutoRotate(on: boolean) { this.autoRotate = on; this.controls.autoRotate = on; }
  setBouquetVisible(v: boolean) { this.bouquet.group.visible = v; }

  /** Keep the bouquet framed in the space between the top bar and any bottom sheet. */
  setInsets(top: number, bottom: number) {
    this.insetTarget = { top, bottom };
    this.distTarget = this.fitDistance(this.insetTarget);
  }

  /** Swoop down from the sky onto the bouquet. */
  flyIn(dur = 3.2) {
    const d = this.fitDistance(this.insetTarget);
    this.fly = { t: 0, from: new THREE.Vector3(0, 6, 24), dur };
    this.camera.position.copy(this.fly.from);
    this.distTarget = d;
    this.controls.enabled = false;
  }

  /** A small JPEG of the current view, cropped to the framed region. */
  snapshot(w = 300, h = 400): string {
    this.composer.render();
    const src = this.canvas;
    const pr = this.renderer.getPixelRatio();
    const top = this.insets.top * pr, bottom = this.insets.bottom * pr;
    const regionH = src.height - top - bottom;
    const regionW = Math.min(src.width, regionH * (w / h));
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d')!;
    x.drawImage(src, (src.width - regionW) / 2, top, regionW, regionH, 0, 0, w, h);
    return c.toDataURL('image/jpeg', 0.72);
  }

  private fitDistance(ins: { top: number; bottom: number }): number {
    const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight;
    const R = Math.max(120, h - ins.top - ins.bottom);
    const d = h / 2 - (ins.top + R / 2);
    const F = h + 2 * Math.abs(d);
    const ppw = Math.min((R * 0.94) / OBJ_H, (w * 0.94) / OBJ_W);
    return F / (2 * Math.tan((FOV / 2) * Math.PI / 180) * ppw);
  }

  private applyProjection() {
    const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight;
    const R = Math.max(120, h - this.insets.top - this.insets.bottom);
    const d = h / 2 - (this.insets.top + R / 2);
    const F = h + 2 * Math.abs(d);
    this.camera.aspect = w / F;
    this.camera.setViewOffset(w, F, 0, Math.abs(d) + d, w, h);
    this.camera.updateProjectionMatrix();
    const fit = this.fitDistance(this.insets);
    this.controls.minDistance = fit * 0.45;
    this.controls.maxDistance = fit * 1.7;
  }

  private resize() {
    const w = innerWidth, h = innerHeight;
    this.renderer.setSize(w, h, false);
    this.composer.setSize(w, h);
    this.bloom.resolution.set(w / 2, h / 2);
    this.applyProjection();
    this.distTarget = this.fitDistance(this.insetTarget);
  }

  private setupPicking() {
    let down: { x: number; y: number; t: number } | null = null;
    const ray = new THREE.Raycaster();
    this.canvas.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
    this.canvas.addEventListener('pointerup', e => {
      if (!down || !this.onPick) return;
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      const quick = performance.now() - down.t < 450;
      down = null;
      if (moved > 8 || !quick) return;
      const ndc = new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
      ray.setFromCamera(ndc, this.camera);
      this.onPick(this.bouquet.pick(ray));
    });
  }

  private tick() {
    this.clock.update();
    const dt = Math.min(0.05, this.clock.getDelta());
    const t = this.clock.getElapsed();

    // ease insets so the bouquet glides when sheets open and close
    const k = 1 - Math.exp(-dt * 6);
    const it = this.insets, tt = this.insetTarget;
    if (Math.abs(it.top - tt.top) > 0.3 || Math.abs(it.bottom - tt.bottom) > 0.3) {
      it.top += (tt.top - it.top) * k; it.bottom += (tt.bottom - it.bottom) * k;
      this.applyProjection();
    }

    if (this.fly) {
      this.fly.t += dt;
      const p = Math.min(1, this.fly.t / this.fly.dur);
      const e = 1 - Math.pow(1 - p, 3);
      const end = new THREE.Vector3(0, 0.55, 8).normalize().multiplyScalar(this.distTarget ?? 8).add(TARGET);
      // arc in from above, turning a little as it comes
      const ang = (1 - e) * 1.2;
      const from = this.fly.from.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), ang);
      this.camera.position.lerpVectors(from, end, e);
      this.camera.lookAt(TARGET);
      if (p >= 1) { this.fly = null; this.controls.enabled = true; this.distTarget = null; }
    } else if (this.distTarget !== null) {
      const off = this.camera.position.clone().sub(this.controls.target);
      const cur = off.length();
      const next = cur + (this.distTarget - cur) * (1 - Math.exp(-dt * 3));
      this.camera.position.copy(this.controls.target).add(off.setLength(next));
      if (Math.abs(next - this.distTarget) < 0.01) this.distTarget = null;
    }

    if (!this.fly) this.controls.update(dt);
    const px = this.renderer.getPixelRatio();
    this.sky.update(t, dt, px);
    this.bouquet.update(t, dt);
    this.composer.render();
  }
}

/** Render a small portrait of each flower for the shelf. */
export function renderFlowerIcons(ids: string[], size = 160): Record<string, string> {
  const out: Record<string, string> = {};
  const canvas = document.createElement('canvas');
  const r = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true });
  r.setSize(size, size, false);
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  addLights(scene);
  const cam = new THREE.PerspectiveCamera(30, 1, 0.01, 20);
  for (const id of ids) {
    const mesh = new THREE.Mesh(flowerGeometry(id), petalMaterial());
    mesh.rotation.x = 0.75;
    scene.add(mesh);
    const box = new THREE.Box3().setFromObject(mesh);
    const c = box.getCenter(new THREE.Vector3());
    const rad = box.getSize(new THREE.Vector3()).length() / 2;
    cam.position.set(c.x, c.y + rad * 0.3, c.z + rad / Math.tan(15 * Math.PI / 180) * 0.95);
    cam.lookAt(c);
    r.render(scene, cam);
    out[id] = canvas.toDataURL('image/png');
    scene.remove(mesh);
  }
  r.dispose();
  r.forceContextLoss();
  return out;
}
