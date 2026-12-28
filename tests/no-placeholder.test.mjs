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
  for (const f of ['api/process-queue.js', 'src/lib/ugcApi.ts', 'src/lib/autoRunner.ts', 'api/distribute.js', 'api/kling.js']) {
    const src = readFileSync(f, 'utf8');
    for (const m of src.matchAll(/(?<![\w])status: (?:isRL \? )?'([a-z_]+)'(?: : '([a-z_]+)')?/g)) {
      for (const s of [m[1], m[2]].filter(Boolean)) assert.ok(allowed.includes(s), `${f}: '${s}'`);
    }
  }
});

test('dashboard and video route never fall back to a placeholder video', () => {
  const ugc = readFileSync('src/lib/ugcApi.ts', 'utf8');
  assert.doesNotMatch(ugc, /videoUrl = getDevModeVideoUrl\(\)/);
  assert.doesNotMatch(ugc, /videoUrl = DEV_MODE_VIDEO_URL/);
  const kling = readFileSync('api/kling.js', 'utf8');
  assert.doesNotMatch(kling, /DEV_MODE_VIDEO/);
});
test('distribute refuses placeholder creatives before any platform call', () => {
  const src = readFileSync('api/distribute.js', 'utf8');
  const guards = [...src.matchAll(/isPlaceholderCreative\(creative\)/g)].map(m => m.index);
  assert.equal(guards.length, 2);
  const firstCall = src.indexOf('await distributor(creative');
  assert.ok(guards[0] < firstCall);
});
test('browser engine does not auto-post unless turned on', () => {
  const src = readFileSync('src/lib/autoRunner.ts', 'utf8');
  assert.match(src, /autoPost: false,/);
  assert.match(src, /globalState\.autoPost = opts\.autoPost === true/);
  assert.ok(src.indexOf('if (!globalState.autoPost)') < src.indexOf('await postToTwitter('));
});
test('process-queue posts only when AUTO_POST_ENABLED is "true" and marks posted only on success', () => {
  const src = readFileSync('api/process-queue.js', 'utf8');
  const gate = src.indexOf("process.env.AUTO_POST_ENABLED !== 'true'");
  assert.ok(gate > 0 && gate < src.indexOf('/api/distribute'));
  assert.ok(src.indexOf("status: 'failed_post'") < src.indexOf("status: 'posted', posted_at"));
  assert.doesNotMatch(src, /VITE_KLING_API_KEY \|\|/);
});
test('track-click only redirects to allowed hosts', () => {
  const src = readFileSync('api/track-click.js', 'utf8');
  assert.match(src, /ALLOWED_REDIRECT_HOSTS = \['buy\.stripe\.com', 'checkout\.stripe\.com'\]/);
  assert.doesNotMatch(src, /res\.redirect\(302, finalUrl\)/);
});
