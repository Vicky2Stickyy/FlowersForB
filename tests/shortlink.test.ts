import { describe, it, expect, vi, afterEach } from 'vitest';
import { shorten, lengthen, SHORT_API } from '../src/shortlink';

afterEach(() => vi.unstubAllGlobals());
const reply = (body: unknown, status = 200) => Promise.resolve(new Response(JSON.stringify(body), { status }));

describe('short links', () => {
  it('posts the bouquet code and returns the id', async () => {
    const f = vi.fn(() => reply({ id: 'Ab3dE9xQ' }));
    vi.stubGlobal('fetch', f);
    expect(await shorten('abc_DEF')).toBe('Ab3dE9xQ');
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(`${SHORT_API}/b`);
    expect(JSON.parse(init.body as string)).toEqual({ data: 'abc_DEF' });
  });

  it('returns null when the service is down or answers oddly', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('offline'))));
    expect(await shorten('abc')).toBeNull();
    vi.stubGlobal('fetch', vi.fn(() => reply({ error: 'x' }, 500)));
    expect(await shorten('abc')).toBeNull();
    vi.stubGlobal('fetch', vi.fn(() => reply({ id: '../../evil' })));
    expect(await shorten('abc')).toBeNull();
  });

  it('looks a short id back up', async () => {
    vi.stubGlobal('fetch', vi.fn(() => reply({ data: 'abc_DEF' })));
    expect(await lengthen('Ab3dE9xQ')).toBe('abc_DEF');
  });

  it('refuses malformed ids without calling out, and handles misses', async () => {
    const f = vi.fn(() => reply({ error: 'not found' }, 404));
    vi.stubGlobal('fetch', f);
    expect(await lengthen('../x')).toBeNull();
    expect(f).not.toHaveBeenCalled();
    expect(await lengthen('Ab3dE9xQ')).toBeNull();
  });
});
