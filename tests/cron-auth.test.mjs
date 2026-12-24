import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkCronAuth } from '../api/_lib/cron-auth.js';

const req = (auth) => ({ headers: auth === undefined ? {} : { authorization: auth } });

test('refuses every request when CRON_SECRET is not configured (fails closed)', () => {
  const r = checkCronAuth(req('Bearer anything'), {});
  assert.equal(r.ok, false); assert.equal(r.status, 503);
});
test('refuses a request with no Authorization header', () => {
  const r = checkCronAuth(req(), { CRON_SECRET: 's3cret-value' });
  assert.equal(r.ok, false); assert.equal(r.status, 401);
});
test('refuses a wrong or differently sized secret', () => {
  for (const h of ['Bearer wrong', 'Bearer s3cret-valuX', 'Bearer s3cret-value-longer', 's3cret-value', 'Basic s3cret-value']) {
    assert.equal(checkCronAuth(req(h), { CRON_SECRET: 's3cret-value' }).status, 401, h);
  }
});
test('accepts the right Bearer secret', () => {
  assert.equal(checkCronAuth(req('Bearer s3cret-value'), { CRON_SECRET: 's3cret-value' }).ok, true);
});
