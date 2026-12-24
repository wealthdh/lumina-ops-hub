import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Static check: the claim result is read and a lost claim stops the run before Kling or posting.
test('process-queue stops when another run already claimed the creative', () => {
  const src = readFileSync('api/process-queue.js', 'utf8');
  const claimAt = src.indexOf(".update({ status: 'testing' })");
  const stopAt = src.indexOf("reason: 'already_claimed'");
  const klingAt = src.indexOf('klingApiKey) {');
  const postAt = src.indexOf("status: 'posted', posted_at");
  assert.ok(claimAt > 0 && stopAt > claimAt, 'claim result is checked');
  assert.ok(stopAt < klingAt && stopAt < postAt, 'lost claim returns before generation and posting');
  assert.match(src.slice(claimAt, stopAt), /\.eq\('status', 'queued'\)[\s\S]*\.select\('id'\)/);
});
