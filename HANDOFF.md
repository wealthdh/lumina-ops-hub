# HANDOFF: Ops Hub security remediation (Phase 1 + Phase 2)

Branch: `fix/stripe-route-admin-auth` (PR #1). Status: **not merged, not deployed to production.**
A Vercel preview build may run for this branch; that is expected.

## What changed and why
1. **Stripe admin route** (Phase 1): `POST /api/create-payment-links` and `GET ...?action=orders`
   now require an administrator (401 not signed in, 403 not an admin; Stripe never called).
   Wildcard CORS removed; orders `limit` clamped to 1-200.
2. **Scheduled jobs require a secret**: `/api/mt5-sync`, `/api/process-queue` and
   `/api/revenue-sync` refuse any request without `Authorization: Bearer $CRON_SECRET`
   (503 if the secret isn't configured, 401 if wrong). Wildcard CORS removed.
3. **Schedule moved off Vercel's Hobby limit**: Vercel Hobby only allows daily crons, which made
   every deploy fail. `vercel.json` crons are now daily (05:00/05:15/05:30 UTC) as a fallback, and
   `.github/workflows/scheduled-jobs.yml` calls all three routes every 15 minutes with the secret.
   It logs only each route and HTTP status (response bodies are discarded, never printed).
   Free for a public repo. GitHub only runs schedules from the default branch, so it starts
   after merge.
   Revenue sync no longer depends on a run starting at the top of the hour: it runs on every
   scheduler run, re-reads the last 24 hours of Stripe charges (auto-paginated, no 100-charge
   cap) and skips charges already recorded by `reference_id`, so late, skipped or repeated runs
   cannot lose or duplicate a charge.
4. **Scheduled-job errors fixed**: `mt5-sync` no longer writes a nonexistent `ops_jobs.updated_at`
   column (PATCH 400); job and queue lookups use `.maybeSingle()` (no PGRST116/406 when empty);
   `process-queue` calls the existing `update_hook_family_stats` function instead of a missing one.
5. **Registration closed**: the login screen no longer offers sign-up (Supabase sign-ups were also
   turned off in the dashboard).
6. **MT5 bridge credentials**: `mt5_bridge/coinexx_sync.py` reads every credential from a local,
   git-ignored `.env` (see `mt5_bridge/.env.example`) and signs in to Supabase as the owner, so
   Row-Level Security applies and no service key lives on the PC. No credentials in code.
7. **Keys removed from the repo**: the Supabase key copies in `mt5_bridge/coinexx_sync.py` and
   `scripts/e2e-ugc-test.mjs` are replaced with environment variables.
8. **Database hardening** (already applied live, recorded as migrations): privileged database
   functions restricted to trusted roles, shared tables limited to an admin allowlist, storage
   buckets tightened, MT5 bridge allowed to write its own trade income.

## Files
- `api/_lib/admin-auth.js`, `api/_lib/cron-auth.js` (new helpers; not deployed as routes).
- `api/create-payment-links.js`, `api/mt5-sync.js`, `api/process-queue.js`, `api/revenue-sync.js`.
- `src/components/DigitalAssetStore.tsx` (sends the access token), `src/components/AuthGate.tsx`.
- `vercel.json`, `.github/workflows/scheduled-jobs.yml` (new).
- `mt5_bridge/coinexx_sync.py`, `mt5_bridge/.env.example` (new), `mt5_bridge/README.md`.
- `supabase/migrations/20261224000000_phase2_security.sql` + `.rollback.sql`,
  `supabase/migrations/20261224000100_mt5_bridge_income_policy.sql`.
- `scripts/e2e-ugc-test.mjs` (reads its key from the environment).
- Tests: `tests/admin-auth`, `create-payment-links`, `cron-auth`, `scheduled-jobs`, `repo-hygiene`
  (`.test.mjs`), `tests/stub-loader.mjs`. `package.json`: `npm run test:security`.

## Settings status (Dec 24)
Not yet set: the Vercel connector used here has no permission to read or write environment
variables, and GitHub Actions secrets cannot be written from this environment. The owner sets
these three by hand (steps below); choose your own long random `CRON_SECRET` and paste the same
value into both places. It must never be committed, logged or put in this file.

## Credentials found in git history (Dec 24 scan of all 127 commits)
- CoinExx MT5 password in `mt5_bridge/coinexx_sync.py` (removed from the code, still in history):
  must be changed at the broker by the owner. Then put the new one only in `mt5_bridge/.env`.
- Supabase anon (public) key in `mt5_bridge/coinexx_sync.py` and `scripts/e2e-ugc-test.mjs`:
  this key is public by design (it also ships in the web app). Data is protected by Row-Level
  Security, so rotation is not required. Rotating it would invalidate the web app's key, the
  service key used by Vercel and edge functions, and every signed-in session until all are updated.
- No Stripe, service-role, OpenAI, GitHub, AWS or private keys found in history.

## Env vars and secrets (names only) needed before merging
Vercel (Production + Preview):
- `CRON_SECRET`: long random string. **Without it every scheduled job returns 503.**
- `ADMIN_USER_IDS`: the owner's Supabase user id. **Without it the Stripe route refuses everyone.**
- Optional: `ADMIN_EMAILS`, `ADMIN_API_SECRET`, `ADMIN_ALLOWED_ORIGINS`.
GitHub repo (Settings > Secrets and variables > Actions):
- Secret `CRON_SECRET`: same value as in Vercel.
- Optional variable `OPS_HUB_URL` (defaults to https://lumina-ops-hub.vercel.app).
MT5 bridge PC (`mt5_bridge/.env`, never committed): `MT5_LOGIN`, `MT5_PASSWORD`, `MT5_SERVER`,
`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `BRIDGE_EMAIL`, `BRIDGE_PASSWORD`.

## Tests
`npm run test:security` (Node 22): **37 tests, all passing** (Dec 24 rerun). Covers the admin check (401/403,
zero Stripe calls, fail-closed), the cron secret (missing/wrong/right, fail-closed, no wildcard
CORS on all three job routes), and repo hygiene (no committed JWT keys, no hardcoded bridge
passwords, daily Vercel crons, workflow uses the secret with read-only permissions, no sign-up
link, migrations present, scheduler never logs response bodies, revenue sync runs on every
scheduler run and paginates). `vite build` passes.

## Rollback
- Code: revert the PR's commits (or redeploy the previous Vercel production deployment).
- Database: run `supabase/migrations/20261224000000_phase2_security.rollback.sql` in the SQL
  editor (it also lists the two statements that undo the MT5 income policy). It restores the
  previous policies, function grants and bucket settings. The admin allowlist table stays.
- Sign-ups: Supabase > Authentication > Sign In / Providers > "Allow new users to sign up".
- Schedule: disable the GitHub workflow (Actions > Scheduled jobs > Disable) and restore the old
  `vercel.json` cron strings only on a Pro plan.
- Cron secret: unsetting `CRON_SECRET` makes the jobs return 503; it does not reopen them.

## Deploy status / blockers
Nothing merged or deployed to production. Before merging: set `CRON_SECRET` (Vercel + GitHub) and
`ADMIN_USER_IDS` (Vercel). The MT5 bridge needs its `.env` filled in on the trading PC before it
can sync again. Further audit notes are kept in the owner's private handoff, not in this repo.
