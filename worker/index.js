// FlowersForB short links: a tiny Cloudflare Worker backed by Workers KV.
//   POST /b      {"data": "<bouquet code>"}  ->  {"id": "Ab3dE9xQ"}
//   GET  /b/:id                               ->  {"data": "<bouquet code>"}
// The id is derived from the bouquet itself, so sharing the same bouquet twice
// gives the same link and costs no extra storage. Nothing can be listed or changed.

const ALLOWED_ORIGINS = [
  'https://vicky2stickyy.github.io',
  'http://localhost:5173',
  'http://localhost:4173',
];
const MAX_DATA = 8000;
const DATA_RE = /^[A-Za-z0-9_-]+$/;
const ID_RE = /^[A-Za-z0-9]{8,10}$/;
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

function cors(origin) {
  const ok = ALLOWED_ORIGINS.includes(origin);
  return {
    'access-control-allow-origin': ok ? origin : ALLOWED_ORIGINS[0],
    'access-control-allow-methods': 'GET, POST, OPTIONS',
    'access-control-allow-headers': 'content-type',
    'access-control-max-age': '86400',
    vary: 'origin',
  };
}

const json = (body, status, headers) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...headers } });

async function idFor(data, length) {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(data)));
  let id = '';
  for (let i = 0; i < length; i++) id += ALPHABET[digest[i] % ALPHABET.length];
  return id;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get('origin') || '';
    const h = cors(origin);

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });

    if (request.method === 'POST' && url.pathname === '/b') {
      if (!ALLOWED_ORIGINS.includes(origin)) return json({ error: 'forbidden' }, 403, h);
      let body;
      try { body = await request.json(); } catch { return json({ error: 'bad json' }, 400, h); }
      const data = body && body.data;
      if (typeof data !== 'string' || !data || data.length > MAX_DATA || !DATA_RE.test(data)) {
        return json({ error: 'bad bouquet' }, 400, h);
      }
      // same bouquet -> same id; on the (astronomically unlikely) clash, lengthen the id
      for (let len = 8; len <= 10; len++) {
        const id = await idFor(data, len);
        const existing = await env.BOUQUETS.get(id);
        if (existing === data) return json({ id }, 200, h);
        if (existing === null) {
          await env.BOUQUETS.put(id, data);
          return json({ id }, 200, h);
        }
      }
      return json({ error: 'try again' }, 500, h);
    }

    const m = url.pathname.match(/^\/b\/([^/]+)$/);
    if (request.method === 'GET' && m && ID_RE.test(m[1])) {
      const data = await env.BOUQUETS.get(m[1]);
      if (data === null) return json({ error: 'not found' }, 404, h);
      return json({ data }, 200, { ...h, 'cache-control': 'public, max-age=86400, immutable' });
    }

    return json({ error: 'not found' }, 404, h);
  },
};
