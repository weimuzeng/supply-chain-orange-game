import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { makeServer } from '../src/server.js';
import { DEFAULT_DECISION } from '../src/engine.js';
test('browser resources, session isolation, previews, conflicts and report export', async t => {
  const server = makeServer(); server.listen(0, '127.0.0.1'); await once(server, 'listening');
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = `http://127.0.0.1:${server.address().port}`;
  const call = async (path, data) => fetch(base + path, data === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  for (const [path, type] of [['/', 'text/html'], ['/style.css', 'text/css'], ['/app.js', 'text/javascript'], ['/favicon.svg', 'image/svg+xml']]) { const res = await call(path); assert.equal(res.status, 200); assert.ok(res.headers.get('content-type').startsWith(type)); await res.text(); }
  const a = await (await call('/api/games', { seed: 42 })).json(), b = await (await call('/api/games', { seed: 42 })).json();
  assert.notEqual(a.id, b.id);
  const route = `/api/games/${a.id}`;
  const payload = { expectedRound: 0, decision: { ...DEFAULT_DECISION, supplier: 'agile' } };
  assert.equal((await call(route + '/preview', payload)).status, 200);
  assert.equal((await (await call(route)).json()).round, 0);
  assert.equal((await call(route + '/round', payload)).status, 200);
  assert.equal((await call(route + '/round', payload)).status, 409);
  assert.equal((await (await call(`/api/games/${b.id}`)).json()).round, 0);
  const bad = await call(route + '/round', { expectedRound: 1, decision: { ...DEFAULT_DECISION, price: 200 } }); assert.equal(bad.status, 400);
  assert.equal((await (await call(route)).json()).round, 1);
  const report = await call(route + '/export'); assert.match(report.headers.get('content-disposition'), /attachment/); assert.equal((await report.json()).state.round, 1);
  const invalid = await fetch(base + '/api/games', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://evil.example' }, body: '{}' }); assert.equal(invalid.status, 403);
  const missing = await call('/api/games/not-found'); assert.equal(missing.status, 404);
});
