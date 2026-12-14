// Talks to the short-link Worker (see worker/index.js). Every call fails soft:
// null means "use the long link instead".

export const SHORT_API = 'https://flowersforb-links.flowersforb.workers.dev';
const ID_RE = /^[A-Za-z0-9]{8,10}$/;

async function withTimeout(url: string, init: RequestInit = {}, ms = 6000): Promise<Response> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), ms);
  try { return await fetch(url, { ...init, signal: ctl.signal }); }
  finally { clearTimeout(timer); }
}

/** Store a bouquet code; resolves to its short id, or null if that isn't possible right now. */
export async function shorten(code: string): Promise<string | null> {
  try {
    const r = await withTimeout(`${SHORT_API}/b`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ data: code }),
    });
    if (!r.ok) return null;
    const { id } = (await r.json()) as { id?: unknown };
    return typeof id === 'string' && ID_RE.test(id) ? id : null;
  } catch { return null; }
}

/** Look a short id back up; resolves to the bouquet code, or null if it can't be found. */
export async function lengthen(id: string): Promise<string | null> {
  if (!ID_RE.test(id)) return null;
  try {
    const r = await withTimeout(`${SHORT_API}/b/${id}`, {}, 10000);
    if (!r.ok) return null;
    const { data } = (await r.json()) as { data?: unknown };
    return typeof data === 'string' && data ? data : null;
  } catch { return null; }
}
