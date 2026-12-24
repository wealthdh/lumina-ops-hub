import { test } from 'node:test';
import assert from 'node:assert/strict';
import { requireAdmin } from '../api/_lib/admin-auth.js';

const ADMIN_ID = '00000000-0000-0000-0000-00000000a0a0';
const env = { ADMIN_USER_IDS: ADMIN_ID, ADMIN_EMAILS: 'Boss@Example.com', ADMIN_API_SECRET: 's3cret-value' };
const users = {
  'tok-admin': { id: ADMIN_ID, email: 'x@example.com' },
  'tok-email-admin': { id: 'other', email: 'boss@example.com' },
  'tok-user': { id: 'random-user', email: 'someone@example.com' },
};
const getUser = async (t) =>
  users[t] ? { data: { user: users[t] }, error: null } : { data: { user: null }, error: { message: 'bad jwt' } };
const req = (headers = {}) => ({ headers });

test('refuses everything when no admin is configured', async () => {
  const r = await requireAdmin(req({ authorization: 'Bearer tok-admin' }), getUser, {});
  assert.equal(r.ok, false); assert.equal(r.status, 403);
});
test('no credentials -> 401', async () => {
  const r = await requireAdmin(req(), getUser, env);
  assert.deepEqual([r.ok, r.status], [false, 401]);
});
test('invalid token -> 401', async () => {
  const r = await requireAdmin(req({ authorization: 'Bearer nope' }), getUser, env);
  assert.deepEqual([r.ok, r.status], [false, 401]);
});
test('getUser throwing -> 401', async () => {
  const r = await requireAdmin(req({ authorization: 'Bearer x' }), async () => { throw new Error('down'); }, env);
  assert.deepEqual([r.ok, r.status], [false, 401]);
});
test('signed-in non-admin -> 403', async () => {
  const r = await requireAdmin(req({ authorization: 'Bearer tok-user' }), getUser, env);
  assert.deepEqual([r.ok, r.status], [false, 403]);
});
test('admin by user id -> allowed', async () => {
  const r = await requireAdmin(req({ authorization: 'Bearer tok-admin' }), getUser, env);
  assert.equal(r.ok, true); assert.equal(r.userId, ADMIN_ID);
});
test('admin by email, case-insensitive -> allowed', async () => {
  const r = await requireAdmin(req({ authorization: 'bearer tok-email-admin' }), getUser, env);
  assert.equal(r.ok, true);
});
test('correct admin secret -> allowed', async () => {
  const r = await requireAdmin(req({ 'x-admin-secret': 's3cret-value' }), getUser, env);
  assert.deepEqual([r.ok, r.via], [true, 'secret']);
});
test('wrong admin secret falls through to sign-in check -> 401', async () => {
  const r = await requireAdmin(req({ 'x-admin-secret': 'guess' }), getUser, env);
  assert.deepEqual([r.ok, r.status], [false, 401]);
});
test('secret header ignored when ADMIN_API_SECRET unset', async () => {
  const r = await requireAdmin(req({ 'x-admin-secret': '' }), getUser, { ADMIN_USER_IDS: ADMIN_ID });
  assert.deepEqual([r.ok, r.status], [false, 401]);
});
