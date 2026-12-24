import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';

register('./stub-loader.mjs', import.meta.url);

const ROUTES = ['mt5-sync', 'process-queue', 'revenue-sync'];
const handlers = {};
before(async () => {
  Object.assign(process.env, { SUPABASE_URL: 'https://stub.invalid', SUPABASE_SERVICE_KEY: 'stub',
    SUPABASE_SERVICE_ROLE_KEY: 'stub', VITE_SUPABASE_URL: 'https://stub.invalid', CRON_SECRET: 'cron-test-secret' });
  for (const r of ROUTES) handlers[r] = (await import(`../api/${r}.js`)).default;
});

function call(name, headers = {}) {
  return new Promise((resolve) => {
    const out = { status: 200, headers: {} };
    const res = {
      setHeader: (k, v) => { out.headers[k.toLowerCase()] = v; },
      status(c) { out.status = c; return this; },
      json(b) { out.body = b; resolve(out); return this; },
      send(b) { out.body = b; resolve(out); return this; },
      end() { resolve(out); return this; },
    };
    Promise.resolve(handlers[name]({ method: 'GET', headers, query: {}, body: {} }, res)).then(() => resolve(out));
  });
}

for (const name of ROUTES) {
  test(`${name}: refuses a request without the cron secret`, async () => {
    const r = await call(name);
    assert.equal(r.status, 401);
  });
  test(`${name}: refuses a wrong cron secret`, async () => {
    const r = await call(name, { authorization: 'Bearer nope' });
    assert.equal(r.status, 401);
  });
  test(`${name}: no wildcard CORS header`, async () => {
    const r = await call(name);
    assert.notEqual(r.headers['access-control-allow-origin'], '*');
  });
}
