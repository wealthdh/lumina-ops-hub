import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';

const files = execSync('git ls-files', { encoding: 'utf8' }).split('\n')
  .filter((f) => f && existsSync(f) && !/\.(png|jpe?g|gif|ico|webp|mp4|lock|woff2?)$/i.test(f) && !f.includes('package-lock'));

test('no Supabase/JWT keys are committed', () => {
  const jwt = /eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/;
  const hits = files.filter((f) => jwt.test(readFileSync(f, 'utf8')));
  assert.deepEqual(hits, []);
});
test('Vercel crons are daily (Hobby plan limit)', () => {
  const { crons = [] } = JSON.parse(readFileSync('vercel.json', 'utf8'));
  for (const c of crons) {
    const [min, hour] = c.schedule.split(/\s+/);
    assert.match(min, /^\d+$/, c.path); assert.match(hour, /^\d+$/, c.path);
  }
});
test('scheduled-jobs workflow sends the cron secret and needs no write access', () => {
  const wf = readFileSync('.github/workflows/scheduled-jobs.yml', 'utf8');
  assert.match(wf, /secrets\.CRON_SECRET/); assert.match(wf, /Authorization: Bearer/);
  assert.match(wf, /contents:\s*read/);
});
test('public sign-up is not offered in the login screen', () => {
  assert.doesNotMatch(readFileSync('src/components/AuthGate.tsx', 'utf8'), /Sign up/);
});
test('Phase 2 migrations and rollback are present', () => {
  for (const f of ['supabase/migrations/20261224000000_phase2_security.sql',
    'supabase/migrations/20261224000000_phase2_security.rollback.sql',
    'supabase/migrations/20261224000100_mt5_bridge_income_policy.sql']) assert.ok(existsSync(f), f);
});
test('scheduler never logs response bodies', () => {
  const wf = readFileSync('.github/workflows/scheduled-jobs.yml', 'utf8');
  assert.match(wf, /-o \/dev\/null/);
  assert.doesNotMatch(wf, /head -c|cat \/tmp|tee |out\.json/);
});
test('revenue sync does not depend on the run starting at the top of the hour', () => {
  const wf = readFileSync('.github/workflows/scheduled-jobs.yml', 'utf8');
  assert.doesNotMatch(wf, /date -u \+%M/);
  const callLine = wf.split('\n').find((l) => l.includes('call /api/revenue-sync'));
  assert.ok(callLine && /^\s{10}call /.test(callLine), 'revenue-sync is called unconditionally');
  const src = readFileSync('api/revenue-sync.js', 'utf8');
  assert.match(src, /for await \(const charge of stripe\.charges\.list/);
  assert.match(src, /reference_id/);
});
test('scheduler client timeouts fit inside the job timeout', () => {
  const wf = readFileSync('.github/workflows/scheduled-jobs.yml', 'utf8');
  const jobMin = Number(/timeout-minutes:\s*(\d+)/.exec(wf)[1]);
  const total = [...wf.matchAll(/^\s+call \/api\/[\w-]+ (\d+)/gm)].reduce((a, m) => a + Number(m[1]), 0);
  assert.ok(total > 0 && total < jobMin * 60, `${total}s of calls vs ${jobMin} min job`);
});
test('MT5 integration is fully removed from code and config', () => {
  for (const f of ['api/mt5.js', 'api/mt5-sync.js', 'mt5_bridge/coinexx_sync.py', 'src/lib/mt5Bridge.ts', 'src/hooks/useMT5.ts']) {
    assert.ok(!existsSync(f), `${f} still exists`);
  }
  const code = files.filter((f) => /^(src|api)\//.test(f) || ['vercel.json', 'vite.config.js', '.env.example', '.github/workflows/scheduled-jobs.yml'].includes(f));
  const hits = code.filter((f) => /useMT5|mt5Bridge|\/api\/mt5|MT5_API_KEY|MT5_BRIDGE_URL|BRIDGE_API_KEY/.test(readFileSync(f, 'utf8')));
  assert.deepEqual(hits, []);
});
test('Kling setup check is free and the paid e2e test is opt-in', () => {
  const ugc = readFileSync('src/lib/ugcApi.ts', 'utf8');
  const fn = ugc.slice(ugc.indexOf('export async function isKlingConfigured'));
  assert.match(fn.slice(0, 400), /action=config/);
  assert.doesNotMatch(fn.slice(0, 400), /text2video/);
  const e2e = readFileSync('scripts/e2e-test.js', 'utf8');
  assert.match(e2e, /RUN_PAID_KLING_TEST !== '1'/);
});
