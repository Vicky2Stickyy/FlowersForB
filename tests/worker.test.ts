// @vitest-environment node
import { describe, it, expect, beforeEach } from 'vitest';
import worker from '../worker/index.js';

class FakeKV {
  store = new Map<string, string>();
  async get(k: string) { return this.store.get(k) ?? null; }
  async put(k: string, v: string) { this.store.set(k, v); }
}

const ORIGIN = 'https://vicky2stickyy.github.io';
let env: { BOUQUETS: FakeKV };
const call = (path: string, init: RequestInit = {}, origin = ORIGIN) =>
  worker.fetch(new Request('https://links.example' + path, { ...init, headers: { origin, 'content-type': 'application/json', ...(init.headers || {}) } }), env);

describe('short-link worker', () => {
  beforeEach(() => { env = { BOUQUETS: new FakeKV() }; });

  it('stores a bouquet and gives it back by id', async () => {
    const r = await call('/b', { method: 'POST', body: JSON.stringify({ data: 'eyJ2IjoxfQ' }) });
    expect(r.status).toBe(200);
    const { id } = await r.json() as { id: string };
    expect(id).toMatch(/^[A-Za-z0-9]{8}$/);
    const g = await call('/b/' + id);
    expect(g.status).toBe(200);
    expect(await g.json()).toEqual({ data: 'eyJ2IjoxfQ' });
    expect(g.headers.get('access-control-allow-origin')).toBe(ORIGIN);
  });

  it('gives the same id for the same bouquet without writing twice', async () => {
    const body = JSON.stringify({ data: 'abc_DEF-123' });
    const a = await (await call('/b', { method: 'POST', body })).json() as { id: string };
    const b = await (await call('/b', { method: 'POST', body })).json() as { id: string };
    expect(a.id).toBe(b.id);
    expect(env.BOUQUETS.store.size).toBe(1);
  });

  it('rejects bad payloads', async () => {
    for (const body of ['nope', JSON.stringify({}), JSON.stringify({ data: 'has spaces!' }), JSON.stringify({ data: 'a'.repeat(9000) })]) {
      const r = await call('/b', { method: 'POST', body });
      expect(r.status).toBe(400);
    }
    expect(env.BOUQUETS.store.size).toBe(0);
  });

  it('refuses writes from other sites', async () => {
    const r = await call('/b', { method: 'POST', body: JSON.stringify({ data: 'abc' }) }, 'https://evil.example');
    expect(r.status).toBe(403);
  });

  it('404s unknown or malformed ids', async () => {
    expect((await call('/b/zzzzzzzz')).status).toBe(404);
    expect((await call('/b/../../x')).status).toBe(404);
  });

  it('answers CORS preflight', async () => {
    const r = await call('/b', { method: 'OPTIONS' });
    expect(r.status).toBe(204);
    expect(r.headers.get('access-control-allow-methods')).toContain('POST');
  });
});
