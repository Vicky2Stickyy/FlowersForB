import { describe, it, expect } from 'vitest';
import { emptyBouquet, addStem, encode, decode, MAX_STEMS, MAX_NOTE } from '../src/state';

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
    b.stems = [{ f: 'rose', x: 0, y: 0, r: 0, s: 1 }, { f: 'moonflower9000', x: 0, y: 0, r: 0, s: 1 }];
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
});
