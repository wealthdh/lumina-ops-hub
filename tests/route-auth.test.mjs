import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { readFileSync } from 'node:fs';

register('./stub-loader.mjs', import.meta.url);

const ADMIN_ID = '00000000-0000-0000-0000-00000000a0a0';
let kling, distribute, mt5, requireAdminEdge;
before(async () => {
  Object.assign(process.env, {
    SUPABASE_URL: 'https://stub.invalid', SUPABASE_SERVICE_KEY: 'stub', SUPABASE_ANON_KEY: 'stub-anon',
    ADMIN_USER_IDS: ADMIN_ID, CRON_SECRET: 'cron-test-secret',
    KLING_ACCESS_KEY: 'ak_test', KLING_SECRET_KEY: 'sk_test',
  });
  delete process.env.ADMIN_API_SECRET; delete process.env.ADMIN_EMAILS; delete process.env.MT5_BRIDGE_URL;
  globalThis.__users = { 'tok-admin': { id: ADMIN_ID }, 'tok-user': { id: 'someone-else' } };
  kling = (await import('../api/kling.js')).default;
  distribute = (await import('../api/distribute.js')).default;
  mt5 = (await import('../api/mt5.js')).default;
  ({ requireAdminEdge } = await import('../api/_lib/edge-admin.js'));
});

function call(handler, method, { headers = {}, query = {}, body = {} } = {}) {
  return new Promise((resolve) => {
    const out = { status: 200, headers: {} };
    const res = {
      setHeader: (k, v) => { out.headers[k.toLowerCase()] = v; },
      status(c) { out.status = c; return this; },
      json(b) { out.body = b; resolve(out); return this; },
      send(b) { out.body = b; resolve(out); return this; },
      end() { resolve(out); return this; },
    };
    Promise.resolve(handler({ method, headers, query, body }, res)).then(() => resolve(out));
  });
}

for (const [name, get, method, query] of [
  ['kling text2video', () => kling, 'POST', { action: 'text2video' }],
  ['kling status', () => kling, 'GET', { action: 'status', task_id: 'x' }],
  ['distribute', () => distribute, 'POST', { action: 'distribute' }],
  ['distribute connections', () => distribute, 'GET', { action: 'connections' }],
]) {
  test(`${name}: no sign-in -> 401`, async () => {
    assert.equal((await call(get(), method, { query })).status, 401);
  });
  test(`${name}: signed-in non-admin -> 403`, async () => {
    assert.equal((await call(get(), method, { query, headers: { authorization: 'Bearer tok-user' } })).status, 403);
  });
  test(`${name}: no wildcard CORS`, async () => {
    const r = await call(get(), method, { query });
    assert.notEqual(r.headers['access-control-allow-origin'], '*');
  });
}

test('kling: wrong cron secret is not accepted as admin', async () => {
  assert.equal((await call(kling, 'POST', { query: { action: 'text2video' }, headers: { authorization: 'Bearer cron-test-secret' } })).status, 401);
});
test('distribute: the scheduler secret passes the auth check', async () => {
  const r = await call(distribute, 'GET', { query: { action: 'nope' }, headers: { authorization: 'Bearer cron-test-secret' } });
  assert.notEqual(r.status, 401); assert.notEqual(r.status, 403);
});

const edgeReq = (auth) => new Request('https://x.test/api/mt5/order', { method: 'POST', headers: auth ? { authorization: auth } : {} });
const fakeFetch = async (_u, opts) => {
  const tok = opts.headers.Authorization.replace('Bearer ', '');
  const u = globalThis.__users[tok];
  return { ok: !!u, json: async () => u };
};
test('mt5 proxy: no sign-in -> 401, no CORS header', async () => {
  const r = await mt5(edgeReq());
  assert.equal(r.status, 401);
  assert.equal(r.headers.get('access-control-allow-origin'), null);
});
test('edge admin check: non-admin 403, admin ok, unconfigured fails closed', async () => {
  assert.equal((await requireAdminEdge(edgeReq('Bearer tok-user'), process.env, fakeFetch)).status, 403);
  assert.equal((await requireAdminEdge(edgeReq('Bearer tok-admin'), process.env, fakeFetch)).ok, true);
  assert.equal((await requireAdminEdge(edgeReq('Bearer bad'), process.env, fakeFetch)).status, 401);
  assert.equal((await requireAdminEdge(edgeReq('Bearer tok-admin'), { SUPABASE_URL: 'x' }, fakeFetch)).status, 403);
});
test('dashboard no longer ships an MT5 key and sends the sign-in token', () => {
  for (const f of ['src/lib/mt5Bridge.ts', 'src/lib/ugcApi.ts', 'src/lib/distributeApi.ts']) {
    const s = readFileSync(f, 'utf8');
    assert.doesNotMatch(s, /VITE_MT5_API_KEY/); assert.match(s, /authHeaders\(\)/, f);
  }
  assert.match(readFileSync('api/process-queue.js', 'utf8'), /Authorization: `Bearer \$\{process\.env\.CRON_SECRET\}`/);
});
