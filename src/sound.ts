// Soft synthesized sound: chimes for interactions and a slow generative pad.
// The AudioContext is only created after a user gesture (required on iOS).

const PREF = 'ffb-music';
const SCALE = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99]; // C major pentatonic-ish

let ctx: AudioContext | null = null;
let master: GainNode;
let wet: GainNode;
let musicTimer: number | undefined;

function audio(): AudioContext {
  if (!ctx) {
    ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5;
    // tiny feedback-delay "room" for a dreamy tail
    const delay = ctx.createDelay(); delay.delayTime.value = 0.32;
    const fb = ctx.createGain(); fb.gain.value = 0.38;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200;
    wet = ctx.createGain(); wet.gain.value = 0.35;
    wet.connect(delay); delay.connect(lp); lp.connect(fb); fb.connect(delay); lp.connect(master);
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq: number, { at = 0, dur = 1.6, vol = 0.12, type = 'sine' as OscillatorType, attack = 0.01 } = {}) {
  const c = audio();
  const t0 = c.currentTime + at;
  const o = c.createOscillator(); o.type = type; o.frequency.value = freq;
  const g = c.createGain();
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(master); g.connect(wet);
  o.start(t0); o.stop(t0 + dur + 0.05);
}

const pick = <T,>(a: T[]) => a[(Math.random() * a.length) | 0];

/** A small bell when something is placed. */
export function chime(): void {
  if (!musicWanted()) return;
  try {
    const f = pick(SCALE.slice(3));
    tone(f, { vol: 0.09, dur: 1.4 });
    tone(f * 2, { vol: 0.025, dur: 0.8 });
  } catch { /* audio unavailable */ }
}

/** A soft rising arpeggio for opening a bouquet. */
export function flourish(): void {
  if (!musicWanted()) return;
  try { [0, 2, 4, 5, 7].forEach((n, i) => tone(SCALE[Math.min(n + 1, SCALE.length - 1)], { at: i * 0.14, vol: 0.07, dur: 2.2 })); } catch { /* */ }
}

function padStep() {
  const root = pick([SCALE[0], SCALE[1], SCALE[3], SCALE[4]]) / 2;
  [1, 1.5, 2.5].forEach((m, i) => tone(root * m, { at: i * 0.05, dur: 7, vol: 0.03, type: 'triangle', attack: 2.4 }));
  if (Math.random() < 0.7) tone(pick(SCALE.slice(2)), { at: 1 + Math.random() * 2, dur: 3, vol: 0.035 });
}

export const musicOn = () => musicTimer !== undefined;
export const musicWanted = () => localStorage.getItem(PREF) === '1';

export function setMusic(on: boolean): void {
  localStorage.setItem(PREF, on ? '1' : '0');
  if (on && musicTimer === undefined) {
    try { audio(); padStep(); musicTimer = window.setInterval(padStep, 5200); } catch { /* */ }
  } else if (!on && musicTimer !== undefined) {
    clearInterval(musicTimer); musicTimer = undefined;
  }
}
