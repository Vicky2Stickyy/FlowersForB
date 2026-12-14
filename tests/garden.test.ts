import { describe, it, expect, beforeEach } from 'vitest';
import { saveToGarden, listGarden, removeFromGarden } from '../src/garden';
import { emptyBouquet, addStem } from '../src/state';

describe('garden', () => {
  beforeEach(() => localStorage.clear());

  it('saves, lists newest first, and removes', () => {
    const a = saveToGarden(addStem(emptyBouquet(), 'rose')!);
    const b = saveToGarden(addStem(emptyBouquet(), 'tulip')!);
    const list = listGarden();
    expect(list.map(e => e.id)).toEqual([b.id, a.id]);
    expect(list[0].bouquet.stems[0].f).toBe('tulip');
    removeFromGarden(a.id);
    expect(listGarden().map(e => e.id)).toEqual([b.id]);
  });

  it('updates an existing entry in place when given its id', () => {
    const a = saveToGarden(addStem(emptyBouquet(), 'rose')!);
    saveToGarden(addStem(emptyBouquet(), 'daisy')!, a.id);
    const list = listGarden();
    expect(list.length).toBe(1);
    expect(list[0].bouquet.stems[0].f).toBe('daisy');
  });

  it('survives corrupt storage', () => {
    localStorage.setItem('ffb-garden', '{nope');
    expect(listGarden()).toEqual([]);
    localStorage.setItem('ffb-garden', JSON.stringify([{ id: 'x', code: 'garbage', at: 1 }]));
    expect(listGarden()).toEqual([]);
  });
});
