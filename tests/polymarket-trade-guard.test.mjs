// Static checks that the polymarket-trade edge function (real-money orders from the hot wallet)
// stays fail-closed: admin sign-in, trading kill switch off by default, explicit confirmation
// of market/side/amount, a per-order cap, and no fake $0 income rows.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync('supabase/functions/polymarket-trade/index.ts', 'utf8');

test('polymarket-trade requires a signed-in admin (fail closed)', () => {
  assert.match(src, /ADMIN_USER_IDS/);
  assert.match(src, /auth\.getUser\(token\)/);
  assert.match(src, /adminIds\.length === 0 \|\| !adminIds\.includes\(user\.id\)/);
  assert.doesNotMatch(src, /const USER_ID = '[0-9a-f-]{36}'/, 'no hard-coded user id');
});

test('bet is off unless POLYMARKET_TRADING_ENABLED is exactly "true"', () => {
  assert.match(src, /Deno\.env\.get\('POLYMARKET_TRADING_ENABLED'\) !== 'true'/);
  const killSwitch = src.indexOf("POLYMARKET_TRADING_ENABLED') !== 'true'");
  const firstOrderCall = src.indexOf('/order`');
  assert.ok(killSwitch > 0 && killSwitch < firstOrderCall, 'kill switch runs before any order call');
});

test('bet needs confirm.market/side/amount matching the order and a size cap', () => {
  assert.match(src, /confirm\.market !== question/);
  assert.match(src, /confirm\.side !== side/);
  assert.match(src, /Number\(confirm\.amount\) !== size/);
  assert.match(src, /POLYMARKET_MAX_BET_USDC/);
});

test('placing a bet does not write a $0 income entry', () => {
  assert.doesNotMatch(src, /amount: 0,/);
});
