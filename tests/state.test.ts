import { describe, it, expect } from 'vitest';
import { emptyBouquet, addStem, encode, decode, rearrange, clampStem, MAX_STEMS, MAX_NOTE } from '../src/state';

describe('bouquet state', () => {
  it('round-trips through encode/decode, including emoji', () => {
    let b = emptyBouquet();
    b = addStem(b, 'rose')!;
    b = addStem(b, 'peony')!;
    b.note = 'for you, always 🌷 — très jolie';
    b.to = 'B';
    b.from = 'me';
    const back = decode(encode(b));
    expect(back).toEqual(b);
  });

  it('returns null for garbage', () => {
    expect(decode('garbage!!')).toBeNull();
    expect(decode('')).toBeNull();
    expect(decode(btoa('{"v":1}'))).toBeNull();
  });

  it('drops unknown flowers and defaults unknown wraps', () => {
    const b = emptyBouquet();
    b.stems = [{ f: 'rose', a: 0, t: 0, h: 0, s: 1 }, { f: 'moonflower9000', a: 0, t: 0, h: 0, s: 1 }];
    (b as any).wrap = 'gold-leaf';
    const back = decode(encode(b))!;
    expect(back.stems.map(s => s.f)).toEqual(['rose']);
    expect(back.wrap).toBe(emptyBouquet().wrap);
  });

  it('refuses stems beyond the max', () => {
    let b = emptyBouquet();
    for (let i = 0; i < MAX_STEMS; i++) b = addStem(b, 'tulip')!;
    expect(b.stems.length).toBe(MAX_STEMS);
    expect(addStem(b, 'tulip')).toBeNull();
  });

  it('truncates long notes on decode', () => {
    const b = emptyBouquet();
    b.note = 'x'.repeat(MAX_NOTE + 50);
    expect(decode(encode(b))!.note.length).toBe(MAX_NOTE);
  });

  it('clamps out-of-range stems from a link', () => {
    const b = emptyBouquet();
    b.stems = [{ f: 'rose', a: -30, t: 7, h: -9, s: 99 }];
    expect(decode(encode(b))!.stems[0]).toEqual({ f: 'rose', a: 330, t: 1, h: -1, s: 1.5 });
  });

  it('rearrange keeps flowers but re-flows positions', () => {
    let b = emptyBouquet();
    b = addStem(addStem(b, 'rose')!, 'tulip')!;
    b.stems[1] = clampStem({ ...b.stems[1], a: 5, t: 0.9, h: 0.5 });
    const r = rearrange(b);
    expect(r.stems.map(s => s.f)).toEqual(['rose', 'tulip']);
    expect(r.stems[1]).toEqual(addStem(addStem(emptyBouquet(), 'rose')!, 'tulip')!.stems[1]);
  });

  it('knows the lilies', () => {
    let b = emptyBouquet();
    b = addStem(addStem(b, 'lily')!, 'tigerlily')!;
    expect(decode(encode(b))!.stems.map(s => s.f)).toEqual(['lily', 'tigerlily']);
  });
});
