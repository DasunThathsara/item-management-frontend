import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import ts from 'typescript';
import { Buffer } from 'node:buffer';
const source = ts.transpileModule(await fs.readFile(new URL('../src/lib/client.ts', import.meta.url), 'utf8'), {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext }
}).outputText;
const { createClient } = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
const original = { accessToken: 'old', refreshToken: 'refresh', user: { id: '1', email: 'home@example.com' } };
const next = { ...original, accessToken: 'new', refreshToken: 'rotated' };
const json = (body, status = 200) => new Response(JSON.stringify(body), { status });
async function setup(handler) {
  let stored = { ...original }, expired = 0;
  globalThis.fetch = handler;
  const client = createClient('http://test/api', { read: async () => stored, write: async value => { stored = value; } }, () => expired++);
  await client.restore();
  return { client, stored: () => stored, expired: () => expired };
}
test('concurrent expiry refreshes once and retries the original mutation', async () => {
  let refreshes = 0, writes = 0;
  const { client, stored } = await setup(async (url, options) => {
    if (url.endsWith('/auth/refresh')) { refreshes++; await new Promise(resolve => setTimeout(resolve, 10)); return json(next); }
    if (options.headers.Authorization === 'Bearer old') return json({}, 401);
    if (options.method === 'POST') { assert.equal(JSON.parse(options.body).name, 'Plates'); writes++; }
    return json({ ok: true });
  });
  await Promise.all([client.api('/items', 'POST', { name: 'Plates' }), client.api('/categories')]);
  assert.equal(refreshes, 1); assert.equal(writes, 1); assert.equal(stored().refreshToken, 'rotated');
});
test('refresh failures preserve saved sessions unless refresh is rejected', async () => {
  const temporary = await setup(async url => url.endsWith('/auth/refresh') ? json({ message: 'Try later' }, 503) : json({}, 401));
  await assert.rejects(temporary.client.api('/items'), /Try later/);
  assert.ok(temporary.stored()); assert.equal(temporary.expired(), 0);
  const invalid = await setup(async () => json({ message: 'Session ended' }, 401));
  await assert.rejects(invalid.client.api('/items'), /Session ended/);
  assert.equal(invalid.stored(), null); assert.equal(invalid.expired(), 1);
});
test('registration stores both tokens and logout clears the saved session', async () => {
  const { client, stored } = await setup(async url => url.endsWith('/auth/register') ? json(next, 201) : new Response(null, { status: 204 }));
  assert.deepEqual(await client.signIn('home@example.com', 'long-password', true), original.user);
  assert.equal(stored().refreshToken, 'rotated');
  await client.signOut(); assert.equal(stored(), null);
});
test('a second unauthorized response stops retrying and clears the session', async () => {
  let calls = 0;
  const { client, expired } = await setup(async url => { calls++; return url.endsWith('/auth/refresh') ? json(next) : json({ message: 'Unauthorized' }, 401); });
  await assert.rejects(client.api('/items'), /Unauthorized/);
  assert.equal(calls, 3); assert.equal(expired(), 1);
});
