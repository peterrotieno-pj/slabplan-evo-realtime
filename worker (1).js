// SlabPlan EVO — Cloudflare Worker: serves the app and a small sync API backed by D1.
// Endpoints (same shape as the D1 guide, so an existing deployment keeps working):
//   GET  /api/projects/:code  -> the saved workspace JSON (404 if the code does not exist)
//   POST /api/projects        -> body { code, name, payload } creates or updates it
const HEADERS = { 'content-type': 'application/json', 'cache-control': 'no-store' };
const CODE_RE = /^[A-Z0-9-]{8,40}$/;       // codes look like SLAB-7K3FQ-9XM2D
const MAX_BYTES = 1_800_000;               // D1 rows must stay under 2 MB
const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: HEADERS });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);   // the app itself
    if (!env.DB) return json({ error: 'D1 binding "DB" is missing in wrangler.toml' }, 500);
    try {
      const m = url.pathname.match(/^\/api\/projects\/([^/]+)$/);
      if (m && request.method === 'GET') {
        const code = decodeURIComponent(m[1]).toUpperCase();
        if (!CODE_RE.test(code)) return json({ error: 'Bad code' }, 400);
        const row = await env.DB.prepare('SELECT payload_json FROM projects WHERE id = ?').bind(code).first();
        if (!row) return json({ error: 'Not found' }, 404);
        return new Response(row.payload_json, { headers: HEADERS });
      }
      if (url.pathname === '/api/projects' && request.method === 'POST') {
        const text = await request.text();
        if (text.length > MAX_BYTES) return json({ error: 'Workspace too large' }, 413);
        let body; try { body = JSON.parse(text); } catch { return json({ error: 'Bad JSON' }, 400); }
        const code = String(body.code || '').toUpperCase();
        if (!CODE_RE.test(code)) return json({ error: 'Bad code' }, 400);
        if (!body.payload || typeof body.payload !== 'object') return json({ error: 'Missing payload' }, 400);
        await env.DB.prepare(
          `INSERT INTO projects (id, name, payload_json, updated_at) VALUES (?, ?, ?, datetime('now'))
           ON CONFLICT(id) DO UPDATE SET name = excluded.name, payload_json = excluded.payload_json, updated_at = datetime('now')`
        ).bind(code, String(body.name || '').slice(0, 120), JSON.stringify(body.payload)).run();
        return json({ ok: true });
      }
      return json({ error: 'Not found' }, 404);
    } catch (e) {
      return json({ error: 'Server error: ' + String((e && e.message) || e).slice(0, 160) }, 500);
    }
  },
};
