// API pro aplikaci Zkoušky retrívrů – Cloudflare Pages Functions + D1.
// Cesty:  GET/POST /api/dogs, PUT/DELETE /api/dogs/:id
//         GET/POST /api/results, PUT/DELETE /api/results/:id
// Hlavičky: X-Owner-Key (náhodný klíč vůdce z prohlížeče), X-Club-Code (kód klubu, je-li nastaven)

const COLLECTIONS = new Set(['dogs', 'results']);
const MAX_BYTES = 32 * 1024;

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });

async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
}

function clean(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  const copy = { ...data };
  delete copy.ownerId; // vlastníka určuje server, ne prohlížeč
  delete copy.id;
  return copy;
}

export async function onRequest({ request, env, params }) {
  if (!env.DB) return json({ error: 'Databáze D1 není připojená (binding DB).' }, 500);

  // Kód klubu: když je v nastavení projektu proměnná CLUB_CODE, bez něj API nepustí dál.
  if (env.CLUB_CODE && request.headers.get('x-club-code') !== env.CLUB_CODE) {
    return json({ error: 'club_code' }, 401);
  }

  const parts = Array.isArray(params.path) ? params.path : [params.path].filter(Boolean);
  const [coll, id] = parts;
  if (!COLLECTIONS.has(coll) || parts.length > 2) return json({ error: 'not_found' }, 404);

  const method = request.method.toUpperCase();
  const key = request.headers.get('x-owner-key') || '';
  const needOwner = method !== 'GET';
  if (needOwner && !/^[A-Za-z0-9_-]{20,100}$/.test(key)) return json({ error: 'owner_key' }, 400);
  const owner = key ? await sha256(key) : null;

  if (method === 'GET' && !id) {
    const { results } = await env.DB.prepare(`SELECT id, owner, data FROM ${coll} ORDER BY created_at`).all();
    return json(results.map((r) => ({ id: r.id, ownerId: r.owner, ...JSON.parse(r.data) })));
  }

  if (method === 'POST' && !id) {
    const text = await request.text();
    if (text.length > MAX_BYTES) return json({ error: 'too_large' }, 413);
    let data;
    try { data = clean(JSON.parse(text)); } catch { data = null; }
    if (!data) return json({ error: 'invalid' }, 400);
    const newId = crypto.randomUUID();
    const now = Date.now();
    await env.DB.prepare(`INSERT INTO ${coll} (id, owner, data, created_at, updated_at) VALUES (?, ?, ?, ?, ?)`)
      .bind(newId, owner, JSON.stringify(data), now, now).run();
    return json({ id: newId, ownerId: owner }, 201);
  }

  if ((method === 'PUT' || method === 'DELETE') && id) {
    const row = await env.DB.prepare(`SELECT owner, data FROM ${coll} WHERE id = ?`).bind(id).first();
    if (!row) return json({ error: 'not_found' }, 404);
    if (row.owner !== owner) return json({ error: 'not_owner' }, 403);
    if (method === 'DELETE') {
      await env.DB.prepare(`DELETE FROM ${coll} WHERE id = ?`).bind(id).run();
      return json({ ok: true });
    }
    const text = await request.text();
    if (text.length > MAX_BYTES) return json({ error: 'too_large' }, 413);
    let patch;
    try { patch = clean(JSON.parse(text)); } catch { patch = null; }
    if (!patch) return json({ error: 'invalid' }, 400);
    const merged = { ...JSON.parse(row.data), ...patch };
    await env.DB.prepare(`UPDATE ${coll} SET data = ?, updated_at = ? WHERE id = ?`)
      .bind(JSON.stringify(merged), Date.now(), id).run();
    return json({ ok: true });
  }

  return json({ error: 'method_not_allowed' }, 405);
}
