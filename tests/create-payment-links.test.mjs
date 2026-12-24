import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';

register('./stub-loader.mjs', import.meta.url);

const ADMIN_ID = '00000000-0000-0000-0000-00000000a0a0';
let handler;
before(async () => {
  Object.assign(process.env, {
    STRIPE_SECRET_KEY: 'sk_test_dummy_for_tests', SUPABASE_URL: 'https://stub.invalid',
    SUPABASE_SERVICE_KEY: 'stub', ADMIN_USER_IDS: ADMIN_ID,
  });
  delete process.env.ADMIN_API_SECRET; delete process.env.ADMIN_EMAILS; delete process.env.ADMIN_ALLOWED_ORIGINS;
  globalThis.__users = { 'tok-admin': { id: ADMIN_ID }, 'tok-user': { id: 'someone-else' } };
  ({ default: handler } = await import('../api/create-payment-links.js'));
});

function call(method, { headers = {}, query = {} } = {}) {
  return new Promise((resolve) => {
    const out = { status: 200, headers: {}, body: undefined };
    const res = {
      setHeader: (k, v) => { out.headers[k.toLowerCase()] = v; },
      status(c) { out.status = c; return this; },
      json(b) { out.body = b; resolve(out); return this; },
      end() { resolve(out); return this; },
    };
    handler({ method, headers, query }, res);
  });
}

test('POST without sign-in is refused and Stripe is never called', async () => {
  globalThis.__stripeCalls = [];
  const r = await call('POST');
  assert.equal(r.status, 401);
  assert.equal(globalThis.__stripeCalls.length, 0);
});
test('GET orders without sign-in is refused', async () => {
  const r = await call('GET', { query: { action: 'orders' } });
  assert.equal(r.status, 401);
  assert.equal(r.body.orders, undefined);
});
test('signed-in non-admin is refused (403) for both actions', async () => {
  globalThis.__stripeCalls = [];
  const h = { authorization: 'Bearer tok-user' };
  assert.equal((await call('POST', { headers: h })).status, 403);
  assert.equal((await call('GET', { headers: h, query: { action: 'orders' } })).status, 403);
  assert.equal(globalThis.__stripeCalls.length, 0);
});
test('admin can read orders', async () => {
  const r = await call('GET', { headers: { authorization: 'Bearer tok-admin' }, query: { action: 'orders' } });
  assert.equal(r.status, 200);
  assert.ok(Array.isArray(r.body.orders));
});
test('admin POST reaches Stripe (stubbed)', async () => {
  globalThis.__stripeCalls = [];
  const r = await call('POST', { headers: { authorization: 'Bearer tok-admin' } });
  assert.ok(globalThis.__stripeCalls.length > 0, 'expected stubbed Stripe calls');
  assert.notEqual(r.status, 401); assert.notEqual(r.status, 403);
});
test('no wildcard CORS header for a foreign origin', async () => {
  const r = await call('OPTIONS', { headers: { origin: 'https://evil.example' } });
  assert.equal(r.headers['access-control-allow-origin'], undefined);
});
