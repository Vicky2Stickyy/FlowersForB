// Saved bouquets, kept on this device.
import { Bouquet, encode, decode } from './state';

const KEY = 'ffb-garden';

interface Stored { id: string; code: string; at: number; thumb?: string }
export interface GardenEntry { id: string; at: number; code: string; thumb?: string; bouquet: Bouquet }

function read(): Stored[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(v) ? v.filter(e => e && typeof e.id === 'string' && typeof e.code === 'string') : [];
  } catch { return []; }
}
function write(list: Stored[]): void {
  try { localStorage.setItem(KEY, JSON.stringify(list)); }
  catch {
    // storage full: drop pictures from older entries, keep the bouquets themselves
    const slim = list.map((e, i) => (i === 0 ? e : { id: e.id, code: e.code, at: e.at }));
    try { localStorage.setItem(KEY, JSON.stringify(slim)); }
    catch { localStorage.setItem(KEY, JSON.stringify(slim.map(e => ({ id: e.id, code: e.code, at: e.at })))); }
  }
}

let counter = 0;
const newId = () => `${Date.now().toString(36)}${(counter++).toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export function saveToGarden(b: Bouquet, id?: string, thumb?: string): GardenEntry {
  const list = read().filter(e => e.id !== id);
  const entry: Stored = { id: id ?? newId(), code: encode(b), at: Date.now(), ...(thumb ? { thumb } : {}) };
  write([entry, ...list]);
  return { ...entry, bouquet: b };
}

export function listGarden(): GardenEntry[] {
  const out: GardenEntry[] = [];
  for (const e of read()) {
    const bouquet = decode(e.code);
    if (bouquet) out.push({ ...e, bouquet });
  }
  return out;
}

export function removeFromGarden(id: string): void {
  write(read().filter(e => e.id !== id));
}
