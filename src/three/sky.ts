// The night: gradient sky with a milky-way band, twinkling stars, shooting
// stars, fireflies around the bouquet, drifting mist and distant hills.
import * as THREE from 'three';

const rand = (a: number, b: number) => a + Math.random() * (b - a);

function skyDome(): THREE.Mesh {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uTime: { value: 0 } },
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      varying vec3 vDir; uniform float uTime;
      float hash(vec3 p){ p = fract(p*0.3183099+.1); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
      float noise(vec3 x){ vec3 i=floor(x); vec3 f=fract(x); f=f*f*(3.0-2.0*f);
        return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
                   mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }
      float fbm(vec3 p){ float v=0.0, a=0.5; for(int i=0;i<5;i++){ v+=a*noise(p); p*=2.03; a*=0.5; } return v; }
      void main(){
        vec3 d = normalize(vDir);
        float h = d.y + 0.16;
        vec3 zenith = vec3(0.0008,0.0012,0.006);
        vec3 mid    = vec3(0.003,0.004,0.016);
        vec3 horiz  = vec3(0.03,0.014,0.045);
        vec3 warm   = vec3(0.11,0.035,0.05);
        vec3 col = mix(horiz, mid, smoothstep(-0.02, 0.25, h));
        col = mix(col, zenith, smoothstep(0.25, 0.9, h));
        col = mix(col, warm, (1.0 - smoothstep(-0.05, 0.12, h)) * 0.55 * smoothstep(-0.3, -0.02, h));
        // milky way band along a tilted great circle
        vec3 n = normalize(vec3(0.55, 0.35, 0.76));
        float band = exp(-pow(dot(d, n) * 3.2, 2.0));
        float cloud = fbm(d * 4.0 + vec3(0.0, 0.0, uTime * 0.003));
        float dust = fbm(d * 9.0 + 3.0);
        vec3 mw = mix(vec3(0.03,0.025,0.08), vec3(0.11,0.08,0.14), cloud) * band * smoothstep(0.35, 0.8, cloud) * (0.6 + 0.6*dust);
        col += mw * 0.55 * smoothstep(-0.05, 0.2, h);
        // soft nebula glow
        col += vec3(0.06,0.012,0.05) * pow(fbm(d*2.0+7.0),3.0) * 0.5 * smoothstep(0.0,0.4,h);
        col *= mix(0.12, 1.0, smoothstep(-0.32, -0.04, h));
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  return new THREE.Mesh(new THREE.SphereGeometry(95, 48, 24), mat);
}

function starField(): THREE.Points {
  const N = 9000;
  const pos = new Float32Array(N * 3), size = new Float32Array(N), phase = new Float32Array(N), col = new Float32Array(N * 3);
  const n = new THREE.Vector3(0.55, 0.35, 0.76).normalize();
  const tmp = new THREE.Vector3();
  const palette = [new THREE.Color('#ffffff'), new THREE.Color('#cfdcff'), new THREE.Color('#ffe7c9'), new THREE.Color('#ffd2dc')];
  for (let i = 0; i < N; i++) {
    // half the stars crowd towards the milky-way band
    for (let tries = 0; tries < 8; tries++) {
      tmp.set(rand(-1, 1), rand(-0.35, 1), rand(-1, 1)).normalize();
      if (i % 2 === 0 || Math.abs(tmp.dot(n)) < 0.18) break;
    }
    pos.set([tmp.x * 85, tmp.y * 85, tmp.z * 85], i * 3);
    const big = Math.random() < 0.04;
    size[i] = big ? rand(4, 6.5) : rand(2, 3.4);
    phase[i] = Math.random() * 100;
    const c = palette[(Math.random() * palette.length) | 0];
    col.set([c.r, c.g, c.b], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  g.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
  g.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    uniforms: { uTime: { value: 0 }, uPx: { value: 1 } },
    vertexShader: `
      attribute float aSize; attribute float aPhase; attribute vec3 aColor;
      uniform float uTime; uniform float uPx; varying float vTw; varying vec3 vCol;
      void main(){
        vTw = 0.55 + 0.45 * sin(uTime * (0.8 + fract(aPhase)*2.2) + aPhase);
        vCol = aColor;
        vec4 mv = modelViewMatrix * vec4(position,1.0);
        gl_PointSize = aSize * uPx * (0.75 + 0.5*vTw);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      varying float vTw; varying vec3 vCol;
      void main(){
        vec2 p = gl_PointCoord - 0.5; float d = length(p);
        float core = smoothstep(0.5, 0.05, d);
        float a = core * core * vTw;
        gl_FragColor = vec4(vCol * 3.0 * a, a);
      }`,
  });
  const pts = new THREE.Points(g, mat);
  pts.frustumCulled = false;
  return pts;
}

/** Shooting stars: a short trail of glowing points racing across the sky. */
class ShootingStars {
  group = new THREE.Group();
  private trails: { pts: THREE.Points; head: THREE.Vector3; dir: THREE.Vector3; life: number; dur: number; active: boolean }[] = [];
  private next = 1.5;
  private readonly TRAIL = 46;

  constructor() {
    for (let k = 0; k < 4; k++) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.TRAIL * 3), 3));
      const fade = new Float32Array(this.TRAIL);
      for (let i = 0; i < this.TRAIL; i++) fade[i] = 1 - i / this.TRAIL;
      g.setAttribute('aFade', new THREE.BufferAttribute(fade, 1));
      const mat = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
        uniforms: { uAlpha: { value: 0 }, uPx: { value: 1 } },
        vertexShader: `attribute float aFade; uniform float uPx; varying float vF;
          void main(){ vF = aFade; vec4 mv = modelViewMatrix*vec4(position,1.0); gl_PointSize = (1.0 + 5.0*pow(aFade,2.0)) * uPx; gl_Position = projectionMatrix*mv; }`,
        fragmentShader: `uniform float uAlpha; varying float vF;
          void main(){ float d = length(gl_PointCoord-0.5); float a = smoothstep(0.5,0.0,d) * pow(vF,1.6) * uAlpha;
            gl_FragColor = vec4(vec3(1.0,0.93,0.85)*2.2*a, a); }`,
      });
      const pts = new THREE.Points(g, mat);
      pts.frustumCulled = false;
      pts.visible = false;
      this.group.add(pts);
      this.trails.push({ pts, head: new THREE.Vector3(), dir: new THREE.Vector3(), life: 0, dur: 1, active: false });
    }
  }

  /** Launch one now (used for the "open" moment). */
  launch(): void {
    const t = this.trails.find(x => !x.active);
    if (!t) return;
    const az = rand(0, Math.PI * 2);
    const el = rand(0.35, 1.0);
    t.head.set(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)).multiplyScalar(80);
    // travel roughly tangentially and downward
    const tangent = new THREE.Vector3(-Math.sin(az), 0, Math.cos(az)).multiplyScalar(Math.random() < 0.5 ? 1 : -1);
    t.dir.copy(tangent).addScaledVector(new THREE.Vector3(0, -1, 0), rand(0.25, 0.7)).normalize();
    t.dur = rand(0.7, 1.5);
    t.life = 0;
    t.active = true;
    t.pts.visible = true;
  }

  update(dt: number, px: number): void {
    this.next -= dt;
    if (this.next <= 0) { this.launch(); this.next = rand(1.8, 6); }
    for (const t of this.trails) {
      if (!t.active) continue;
      t.life += dt;
      const p = t.life / t.dur;
      if (p >= 1) { t.active = false; t.pts.visible = false; continue; }
      t.head.addScaledVector(t.dir, dt * 55);
      const arr = t.pts.geometry.attributes.position as THREE.BufferAttribute;
      const len = Math.min(1, p * 3) * 14;
      for (let i = 0; i < this.TRAIL; i++) {
        const back = (i / this.TRAIL) * len;
        arr.setXYZ(i, t.head.x - t.dir.x * back, t.head.y - t.dir.y * back, t.head.z - t.dir.z * back);
      }
      arr.needsUpdate = true;
      const m = t.pts.material as THREE.ShaderMaterial;
      m.uniforms.uAlpha.value = Math.sin(Math.PI * p) ** 0.6;
      m.uniforms.uPx.value = px;
    }
  }
}

/** Fireflies / glowing motes drifting around the bouquet for depth. */
function fireflies(): THREE.Points {
  const N = 70;
  const pos = new Float32Array(N * 3), seed = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const r = rand(1.6, 7), a = rand(0, Math.PI * 2);
    pos.set([Math.cos(a) * r, rand(-1.6, 2.6), Math.sin(a) * r], i * 3);
    seed[i] = Math.random() * 100;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uPx: { value: 1 } },
    vertexShader: `attribute float aSeed; uniform float uTime; uniform float uPx; varying float vA;
      void main(){
        vec3 p = position;
        p.x += sin(uTime*0.23 + aSeed) * 0.5; p.y += sin(uTime*0.31 + aSeed*1.7) * 0.35; p.z += cos(uTime*0.19 + aSeed*0.7) * 0.5;
        vA = pow(0.5 + 0.5*sin(uTime*(0.6+fract(aSeed)*0.9) + aSeed*3.0), 2.0);
        vec4 mv = modelViewMatrix*vec4(p,1.0);
        gl_PointSize = (30.0 / -mv.z) * uPx * (0.6 + 0.6*fract(aSeed*7.0));
        gl_Position = projectionMatrix*mv;
      }`,
    fragmentShader: `varying float vA;
      void main(){ float d = length(gl_PointCoord-0.5); float a = pow(smoothstep(0.5,0.0,d),2.5) * vA;
        gl_FragColor = vec4(vec3(1.0,0.82,0.5)*3.0*a, a); }`,
  });
  const pts = new THREE.Points(g, mat);
  pts.frustumCulled = false;
  return pts;
}

function softTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d')!;
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function mist(tex: THREE.Texture): THREE.Group {
  const grp = new THREE.Group();
  for (let i = 0; i < 9; i++) {
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: i % 2 ? '#8f7bb8' : '#c4a0c0', transparent: true, opacity: rand(0.05, 0.11), depthWrite: false }));
    const r = rand(5, 16), a = rand(0, Math.PI * 2);
    m.position.set(Math.cos(a) * r, rand(-2.2, -1.2), Math.sin(a) * r);
    m.scale.set(rand(8, 14), rand(2.2, 3.5), 1);
    m.userData.speed = rand(0.01, 0.03) * (Math.random() < 0.5 ? -1 : 1);
    m.userData.a = a; m.userData.r = r;
    grp.add(m);
  }
  return grp;
}

function hills(): THREE.Group {
  const grp = new THREE.Group();
  const layers = [{ r: 40, h: 3.2, c: '#07061a', seed: 1 }, { r: 60, h: 5.5, c: '#040412', seed: 4 }];
  for (const L of layers) {
    const seg = 160;
    const pos: number[] = [];
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * Math.PI * 2;
      const hh = L.h * (0.45 + 0.3 * Math.sin(a * 3 + L.seed) + 0.18 * Math.sin(a * 7 + L.seed * 2) + 0.07 * Math.sin(a * 17));
      const x = Math.cos(a) * L.r, z = Math.sin(a) * L.r;
      pos.push(x, -40, z, x, -8.5 + hh, z);
    }
    const idx: number[] = [];
    for (let i = 0; i < seg; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    grp.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: L.c, side: THREE.DoubleSide, fog: true })));
  }
  return grp;
}

export class NightSky {
  group = new THREE.Group();
  private dome = skyDome();
  private stars = starField();
  private shooting = new ShootingStars();
  private flies = fireflies();
  private mist: THREE.Group;
  glowTexture = softTexture();

  constructor() {
    this.mist = mist(this.glowTexture);
    this.group.add(this.dome, this.stars, this.shooting.group, hills(), this.mist, this.flies);
  }

  burst(): void { for (let i = 0; i < 3; i++) setTimeout(() => this.shooting.launch(), i * 380); }

  update(t: number, dt: number, px: number): void {
    (this.dome.material as THREE.ShaderMaterial).uniforms.uTime.value = t;
    const sm = this.stars.material as THREE.ShaderMaterial;
    sm.uniforms.uTime.value = t; sm.uniforms.uPx.value = px;
    const fm = this.flies.material as THREE.ShaderMaterial;
    fm.uniforms.uTime.value = t; fm.uniforms.uPx.value = px;
    this.stars.rotation.y = t * 0.004;
    this.shooting.update(dt, px);
    for (const m of this.mist.children) {
      m.userData.a += m.userData.speed * dt;
      m.position.x = Math.cos(m.userData.a) * m.userData.r;
      m.position.z = Math.sin(m.userData.a) * m.userData.r;
    }
  }
}
