import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import ts from 'typescript';

// Exercise the real request client without a browser or a running backend.
const source = ts.transpileModule(await fs.readFile(new URL('./api.ts', import.meta.url), 'utf8'), {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext }
}).outputText;
async function setup(handler) {
  const storage = new Map();
  globalThis.sessionStorage = { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key) };
  globalThis.window = new EventTarget();
  globalThis.fetch = handler;
  const client = await import('data:text/javascript;base64,' + Buffer.from(source + `\n// ${Math.random()}`).toString('base64'));
  client.setTokens({ accessToken: 'old-access', refreshToken: 'old-refresh' });
  return client;
}
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });

test('concurrent expired requests share one refresh and replay the original POST unchanged', async () => {
  let refreshCalls = 0;
  const writes = [];
  const client = await setup(async (url, options) => {
    if (url.endsWith('/auth/refresh')) {
      refreshCalls++; assert.equal(JSON.parse(options.body).refreshToken, 'old-refresh');
      await new Promise(resolve => setTimeout(resolve, 15));
      return json({ accessToken: 'new-access', refreshToken: 'new-refresh' });
    }
    if (options.headers.Authorization === 'Bearer old-access') return json({ code: 'ACCESS_TOKEN_EXPIRED' }, 401);
    assert.equal(options.headers.Authorization, 'Bearer new-access');
    writes.push({ method: options.method, body: options.body });
    return json({ ok: true });
  });
  const result = await Promise.all([client.api('/items', 'POST', { name: 'Plates', quantity: 2 }), client.api('/categories')]);
  assert.deepEqual(result, [{ ok: true }, { ok: true }]);
  assert.equal(refreshCalls, 1);
  assert.ok(writes.some(write => write.method === 'POST' && JSON.parse(write.body).name === 'Plates'));
  assert.equal(client.getToken(), 'new-access');
});
test('a late 401 uses the already refreshed token instead of refreshing twice', async () => {
  let refreshCalls = 0;
  const client = await setup(async (url, options) => {
    if (url.endsWith('/auth/refresh')) { refreshCalls++; return json({ accessToken: 'new-access', refreshToken: 'new-refresh' }); }
    if (options.headers.Authorization === 'Bearer old-access') {
      if (url.endsWith('/categories')) await new Promise(resolve => setTimeout(resolve, 20));
      return json({}, 401);
    }
    return json([]);
  });
  await Promise.all([client.api('/items'), client.api('/categories')]);
  assert.equal(refreshCalls, 1);
});
test('invalid refresh ends the session once; retry is bounded', async () => {
  let calls = 0, ended = 0;
  const client = await setup(async () => { calls++; return json({ message: 'Expired session' }, 401); });
  window.addEventListener('session-expired', () => ended++);
  await assert.rejects(client.api('/items'), /Expired session/);
  assert.equal(calls, 2); assert.equal(ended, 1); assert.equal(client.hasSession(), false);
});
test('a rejected retry stops after one refresh', async () => {
  let calls = 0;
  const client = await setup(async url => {
    calls++;
    return url.endsWith('/auth/refresh') ? json({ accessToken: 'new-access', refreshToken: 'new-refresh' }) : json({ message: 'Unauthorized' }, 401);
  });
  await assert.rejects(client.api('/items'), /Unauthorized/);
  assert.equal(calls, 3); assert.equal(client.hasSession(), false);
});
test('temporary refresh failure keeps the session and does not force login', async () => {
  const client = await setup(async url => url.endsWith('/auth/refresh') ? json({ message: 'Temporarily unavailable' }, 503) : json({}, 401));
  let ended = 0; window.addEventListener('session-expired', () => ended++);
  await assert.rejects(client.api('/items'), /Temporarily unavailable/);
  assert.equal(client.hasSession(), true); assert.equal(ended, 0);
});
test('logout during refresh cannot restore a cleared session', async () => {
  let release;
  const pending = new Promise(resolve => { release = resolve; });
  let started;
  const ready = new Promise(resolve => { started = resolve; });
  const client = await setup(async url => {
    if (url.endsWith('/auth/refresh')) { started(); await pending; return json({ accessToken: 'new-access', refreshToken: 'new-refresh' }); }
    return json({}, 401);
  });
  const request = client.api('/items');
  await ready; client.setTokens(null); release();
  await assert.rejects(request, /Session changed/);
  assert.equal(client.hasSession(), false);
});
