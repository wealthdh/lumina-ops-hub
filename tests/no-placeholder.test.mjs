import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('process-queue never posts a placeholder video', () => {
  const src = readFileSync('api/process-queue.js', 'utf8');
  assert.doesNotMatch(src, /placehold\.co/);
  const hold = src.indexOf("reason: 'no_video'");
  const post = src.indexOf("status: 'posted', posted_at");
  const dist = src.indexOf('/api/distribute');
  assert.ok(hold > 0 && hold < post && hold < dist, 'no-video path returns before distribution and posting');
  assert.match(src, /\.update\(\{ status: 'failed', error_reason: reason \}\)/);
});
test('creative statuses written by code are allowed by the database check', () => {
  const allowed = ['queued', 'generating', 'testing', 'ready', 'ready_to_post', 'posted', 'failed', 'failed_post', 'paused', 'archived'];
  for (const f of ['api/process-queue.js', 'src/lib/ugcApi.ts']) {
    const src = readFileSync(f, 'utf8');
    for (const m of src.matchAll(/(?<![\w])status: (?:isRL \? )?'([a-z_]+)'(?: : '([a-z_]+)')?/g)) {
      for (const s of [m[1], m[2]].filter(Boolean)) assert.ok(allowed.includes(s), `${f}: '${s}'`);
    }
  }
});
