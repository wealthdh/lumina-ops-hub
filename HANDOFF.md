# HANDOFF: Ops Hub job list swap, X Income overlap removed (PR #4 update, Dec 28, 2026)

Branch: `fix/full-audit` (draft PR #4). Status: **not merged, not deployed. Database change RUN on Dec 28, 2026 at about 20:45 UTC on the owner's yes.**
Owner's ask: take the five ideas that overlap his separate X Income command center out of the
Ops Hub, so the two command centers never mix. Layout and tab styling are unchanged.

## What changed
- **The 10 jobs** (`src/lib/agentBlueprint.ts`, `BLUEPRINT`):
  - Cut: AI Client Acquisition Funnel (#1), SEO Content Swarm (#3), AI UGC Factory (#4),
    Vibe-Code Agency (#5), AI Consulting (#7). The retired MT5 slot (#8) is reused.
  - Kept: #2 Cross-Market Arb, #6 Polymarket scanner, #9 Voice Hotline, #10 Crypto Arb.
  - Added: #1 Edge Report, #3 Copy-Trader Signals (paper only), #4 Synergy Brain (vault research),
    #5 News-to-Odds Alerts, #7 Funding-Rate Monitor, #8 Market Data Feed. All "planned"; none runs.
  - `CHAINS` and `SETUP_STEPS` updated to match (outreach domain, Pexels/YouTube/Apollo no longer needed).
- **Tab workers** (`TAB_AGENTS`): Lead Agent, Client Agent, Video Agent and Growth Agent removed.
  Market Scanner now feeds the Edge Report; Edge Analyst became Signals Analyst (copy-trader signals,
  paper only); Store Agent sells the Edge Report; Synergy Agent reads the Obsidian vault (read only).
  New planned workers: Feed Keeper, News Watcher, Funding Watcher (tabs marked "(new)", not built).
- **Menu** (`src/components/Sidebar.tsx`): Lead-to-Cash Funnel, UGC Swarm, Growth Dashboard and
  Client Acquisition removed. Their components and routes stay in the code, unreachable from the
  menu, so Codex can decide whether to delete them.
- **Job grid** (`src/components/OpsHub.tsx`): jobs with status `killed` are hidden from the grid
  with an "N retired hidden" note. Money totals still include every job.
- **Database (run Dec 28 on the owner's yes, in the Supabase SQL editor):**
  `supabase/migrations/20261228000100_ops_jobs_swap_x_income_overlap.sql` marked the five overlapping
  jobs `killed` (income and tasks kept; old statuses saved in `ops_jobs_swap_20261228`, RLS on) and
  added the six new jobs as `pending`. Verified after: 5 killed, 6 pending, 5 active. The live site
  shares this database, so its job list changed too. Rollback file alongside.
  Dec 29 (~00:25 UTC), on the owner's yes: "Liquidity Sniper (MT5)" also marked `killed` the same way
  (old status saved in `ops_jobs_swap_20261228`, so the rollback restores it too). Now: 4 active +
  6 pending = 10 shown jobs, 6 killed (hidden, history kept).

## Bugs, env vars, secrets
- No new env vars. No secrets added. No spending, posting, betting or trading anywhere.
- Copy-trader, news and funding jobs are alerts or paper trades only; any real bet or trade is the owner's.

## Tests
- `tsc --noEmit`: pass. `vite build`: pass. `npm run test:security`: 64 of 64 pass.
- Dependencies were installed in the build sandbox with `npm ci --ignore-scripts` to run these checks.

## Deploy status / blockers
- Preview only (Vercel builds this branch). Production untouched.
- Blocked on: Codex review before merge.

# HANDOFF: remove MT5 integration and stop paid Kling checks (PR #3)

Branch: `chore/remove-mt5`, stacked on PR #2 (`fix/route-auth`), which is stacked on PR #1.
Status: **not merged, not deployed.** Merge order: PR #1, PR #2, then this one.

## What changed
1. **MT5 removed** (code only; database tables and rows, and git history, are untouched):
   - Deleted `api/mt5.js` (proxy), `api/mt5-sync.js` (scheduled sync), `api/_lib/edge-admin.js`,
     `mt5_bridge/` (Python bridge and its dependencies), `src/lib/mt5Bridge.ts`,
     `src/hooks/useMT5.ts`, `src/components/EdgeHarmonizer.tsx` (Polymarket-vs-MT5 hedging tool),
     and two unused files (`src/components/LuminaAlpha.tsx`, `src/hooks/useEdgeHarmonizerEngine.ts`).
   - Dashboard: MT5 equity card, live positions table, account footer and ticker items removed
     from Ops Hub; sidebar panel now shows active jobs only; MT5 section removed from Settings;
     MT5 lines removed from the daily briefing; "MT5 Trade" removed from manual income entry
     (old `mt5` income rows still display); MT5 realtime subscription and margin alert removed.
   - The "Twin-Engine" tab is now "Polymarket Markets": the same live Polymarket list, without the
     MT5 half, Mirror Edge or the hard-coded demo arbitrage banner. Polymarket code is unchanged.
   - `vercel.json` and the GitHub Actions scheduler no longer run `mt5-sync`; the Vite dev proxy
     and all MT5 env vars are gone from `.env.example`, `README.md`, `DEPLOYMENT.md` and the
     health-check script.
2. **Video and posting routes** stay admin-only (from PR #2); `distribute` still accepts the
   scheduler secret so the queue job can post.
3. **No paid Kling calls on checks:**
   - New `GET /api/kling?action=config` (admin only) reports whether Kling keys are set and never
     calls Kling: `{ configured, check: "keys_present", generationTested: false }`.
   - `isKlingConfigured()` in the dashboard uses it instead of sending a real "test" generation.
     It means "configured", not "generation tested".
   - `scripts/e2e-test.js` only runs the config check unless `RUN_PAID_KLING_TEST=1` is set; then it
     runs one clearly labelled paid generation. Its MT5 test was removed.
   - Paid generation still happens only where intended: `process-queue` for queued creatives, and
     when you press generate in the dashboard.
4. **Cleanup:** removed six unused npm packages (`framer-motion`, `react-router-dom`,
   `@stripe/stripe-js`, `date-fns`, `axios`, `socket.io-client`) and stray `vite.config` temp files.

## Verification
- `npm run test:security`: **55 tests, all passing** (MT5 tests replaced by checks that no MT5
  code or config remains and that the Kling check is free).
- `tsc --noEmit`: 0 errors. `vite build`: passes.

5. **No placeholder posts:** when the queue job has no real video (Kling not configured, the
   request failed, or the `jose` signing package is missing), it now posts nothing: the creative
   is set to `failed` with an `error_reason` and the run stops before distribution. Re-queue it
   once video generation works. The dashboard's own failure path also now writes `failed`
   instead of `error`, which the database's status check rejected.
   Context (read-only check, Dec 24): 153 of the 172 posted creatives (Apr 9 to Apr 16) used a
   placeholder video; none are queued now. `jose` is still not installed, so no paid generation
   starts on its own.

## Settings after deploy
- Delete from Vercel (no longer read): `VITE_MT5_API_KEY`, `VITE_MT5_BRIDGE_URL`,
  `VITE_MT5_ACCOUNT_ID`, `MT5_API_KEY`, `MT5_BRIDGE_URL`.
- Trading PC: stop and remove the MT5 bridge script and its `.env`.
- Database: `mt5_accounts`, `mt5_trades`, `mt5_snapshots` and MT5 income rows are kept. The two
  MT5 income write policies can stay (unused) or be dropped with the lines in
  `supabase/migrations/20261224000000_phase2_security.rollback.sql`.

## Deploy and rollback
Deploy: after PR #1 and PR #2 are merged and deployed, merge this PR into `main`; when Vercel shows
Ready, sign in and open Ops Hub, Polymarket Markets, UGC Swarm and Settings; then delete the MT5
env vars above. Rollback: promote the previous Vercel deployment, then
`git revert -m 1 <merge-sha>`. No database changes in this PR.

---

# HANDOFF: admin checks on the video, posting and MT5 proxy routes (PR #2)

(The MT5 proxy parts of this section are superseded by PR #3, which removes MT5.)

Branch: `fix/route-auth`, stacked on PR #1 (`fix/stripe-route-admin-auth`). Status: **not merged,
not deployed.** Merge PR #1 first, then this one. Everything below the line is PR #1's handoff.

## What changed
- `api/kling.js` (video generation), `api/distribute.js` (social posting) and `api/mt5.js`
  (MT5 proxy) now require a signed-in administrator (same `ADMIN_USER_IDS` allowlist as the
  Stripe route): 401 without sign-in, 403 for anyone else. `distribute` also accepts the
  scheduler's `CRON_SECRET`, which `process-queue` now sends for its server-to-server call.
- No wildcard CORS on these routes (the dashboard calls them from its own domain).
- `distribute` no longer writes request bodies to the logs.
- `api/mt5.js` no longer reads `VITE_MT5_API_KEY` (VITE_ variables are built into the public
  browser bundle) or the anon key; it uses only server-side `MT5_API_KEY` and the service key.
  New `api/_lib/edge-admin.js` does the admin check for this Edge-runtime route.
- Dashboard: `src/lib/authHeaders.ts` (new) adds the signed-in user's token; used by
  `ugcApi.ts`, `distributeApi.ts` and `mt5Bridge.ts`. `.env.example` updated.
- Tests: `tests/route-auth.test.mjs` (17 tests). `npm run test:security`: **57 tests, all
  passing**; `vite build` passes.

## Settings
- Vercel: `ADMIN_USER_IDS` and `CRON_SECRET` (already required by PR #1).
- Vercel: `MT5_API_KEY` = the same value as `BRIDGE_API_KEY` in `mt5_bridge/.env`, only if the
  Vercel proxy should reach the bridge (`MT5_BRIDGE_URL`). Pick a new value: the old key was in
  the browser bundle. After deploying, delete `VITE_MT5_API_KEY` from Vercel.
- Local dev: the Vite dev proxy to the bridge sends no key, so MT5 calls in `npm run dev` get
  401 by design (adding the key there would let any web page on the PC use it).

## Deploy and rollback
Deploy: merge PR #1 and follow its procedure; then merge this PR into `main`; after the Vercel
deployment is Ready, sign in and check the UGC pipeline, the distribution panel and the MT5
panel load; then delete `VITE_MT5_API_KEY` from Vercel.
Rollback: promote the previous Vercel production deployment, then `git revert -m 1 <merge-sha>`.
No database changes in this PR.

---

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
`npm run test:security` (Node 22): **40 tests, all passing** (Dec 24 final rerun). Covers the admin check (401/403,
zero Stripe calls, fail-closed), the cron secret (missing/wrong/right, fail-closed, no wildcard
CORS on all three job routes), and repo hygiene (no committed JWT keys, no hardcoded bridge
passwords, daily Vercel crons, workflow uses the secret with read-only permissions, no sign-up
link, migrations present, scheduler never logs response bodies, revenue sync runs on every
scheduler run and paginates, atomic queue claim, scheduler timeouts fit the job limit, local MT5
bridge requires a key). `vite build` passes.

## Final review (Dec 24)
1. **Production blockers in this PR:** none in the code. Before merging, the three settings below
   must exist, or every scheduled job returns 503 and the Stripe admin route refuses everyone.
   Other existing Vercel env vars (Stripe, Supabase service key, Kling, social APIs) could not be
   listed from here; they are unchanged by this PR.
2. **Tests:** `npm run test:security`: **40 tests, all passing**; `vite build` passes.
3. **GitHub Actions schedule:** valid `*/15` cron; runs only from `main` (the default branch), so
   it starts after merge; `permissions: contents: read`; no third-party actions (no supply-chain
   pins needed); secret only read from `secrets.CRON_SECRET`; only route + HTTP status logged;
   `concurrency` group allows one run at a time (a late run waits, never overlaps); per-call
   timeouts (70s/310s/70s) fit inside the 10-minute job limit; a missing secret or any non-2xx/3xx
   response fails the run, so GitHub emails the owner. GitHub may delay runs by several minutes
   and pauses schedules after 60 days with no repo activity.
4. **Credentials and permissions:** only the MT5 password (changed by the owner on Dec 24) and the
   public Supabase anon key were ever committed. Database: RLS on every public table; the only
   open read policies are the public product and market lists; no privileged function is callable
   without sign-in; one public bucket (generated videos, server upload only). Some older API
   routes still need hardening; the list is in the owner's private notes, not in this public repo.
5. **Stripe admin check:** verified. Session token checked with Supabase, then the user id/email
   must be on the allowlist; optional script secret uses a constant-time compare; refuses everyone
   when unconfigured; no wildcard CORS; runs before any Stripe call. Prefer `ADMIN_USER_IDS` over
   `ADMIN_EMAILS`.
6. **MT5 bridge:** credentials only in `mt5_bridge/.env`; signs in as the owner (RLS applies).
   New in this review: the local REST bridge now requires `BRIDGE_API_KEY` in an `X-LP-Api-Key`
   header on every request and no longer sends `Access-Control-Allow-Origin: *`, so web pages open
   on the trading PC cannot call it. Remaining setup is in the deploy steps below.
7. **Double execution:** `process-queue` now claims a creative atomically (only the run whose
   update moves it from `queued` returns it; others stop), so one creative is never generated or
   posted twice. `revenue-sync` is protected by the unique index on `income_entries.reference_id`
   (verified in the database). `mt5-sync` recomputes totals and overwrites them, so repeats are
   harmless. GitHub runs cannot overlap each other; the daily Vercel fallback crons can overlap a
   GitHub run and are safe for the same reasons.

## Exact deployment procedure
1. Generate one value locally (for example `openssl rand -hex 32`). Do not paste it anywhere else.
2. Vercel > lumina-ops-hub > Settings > Environment Variables, for Production and Preview:
   `CRON_SECRET` = that value; `ADMIN_USER_IDS` = the owner's Supabase user id.
3. GitHub > wealthdh/lumina-ops-hub > Settings > Secrets and variables > Actions >
   New repository secret: `CRON_SECRET` = the same value.
4. Check Actions are enabled: GitHub > Settings > Actions > General > "Allow all actions".
5. Merge PR #1 into `main` (squash or merge commit). Vercel builds and deploys production from
   `main` automatically.
6. When the deployment shows Ready: GitHub > Actions > Scheduled jobs > Run workflow. All three
   lines must show HTTP 200. Then open the dashboard, sign in, and use "Initialize store" once to
   confirm the admin route accepts you.
7. Trading PC: `git pull`, `pip install MetaTrader5 supabase python-dotenv`, copy
   `mt5_bridge/.env.example` to `mt5_bridge/.env`, fill in every value (new MT5 password,
   Supabase URL + anon key, Ops Hub login, a new `BRIDGE_API_KEY`), run
   `python coinexx_sync.py --test`, then start it normally. If the Vercel `/api/mt5` proxy should
   reach the bridge, set the same key as `MT5_API_KEY` in Vercel.
8. Next morning: check the Actions run history (runs every 15 minutes, all green) and the
   dashboard's revenue and MT5 figures.

## Rollback procedure
- **App code:** Vercel > Deployments > previous production deployment > "Promote to Production"
  (instant), then revert the merge commit on `main` (`git revert -m 1 <merge-sha>`) so the next
  deploy matches.
- **Scheduler:** GitHub > Actions > Scheduled jobs > "..." > Disable workflow. The daily Vercel
  crons keep running.
- **Database:** run `supabase/migrations/20261224000000_phase2_security.rollback.sql` in the SQL
  editor, plus the two `drop policy` lines it lists for the MT5 income policy. This restores the
  previous policies, function grants and bucket settings (the admin allowlist table stays).
  Only do this if something the owner needs is blocked: it reopens the old exposure.
- **Sign-ups:** Supabase > Authentication > Sign In / Providers > "Allow new users to sign up".
- **Settings:** removing `CRON_SECRET` makes the jobs return 503 (they do not reopen);
  removing `ADMIN_USER_IDS` makes the Stripe admin route refuse everyone.
- **MT5 bridge:** run the previous version of `coinexx_sync.py` only after putting credentials
  back in a local `.env`; never commit them.

## Deploy status / blockers
Nothing merged or deployed to production. Remaining steps for the owner: the three settings,
then the merge and the steps above. Further audit notes are kept in the owner's private handoff.

## Full app audit (Dec 28, branch fix/full-audit, stacked on chore/remove-mt5 / PR #3)
Not merged, not deployed. Production is still the April build, so the live site shows none of this.

What changed (per tab):
- Shell/Sidebar: Money Flow, Client Acquisition, Agent Fleet, AI Education Hub and Settings were blank or unreachable (routes lost in commit 7424fb6); routed again. "24/7 AUTO - ALL JOBS LIVE" claim removed.
- Ops Hub dashboard: garbled stat cards (double-encoded UTF-8 in OpsHub.tsx) fixed; job cards say ACTIVE/PAUSED and "status is a label"; earnings come only from logged income (no seeded profit or projections); dead buttons removed; briefing uses local date; errors shown instead of silent failures.
- Money Flow, Scenario Runner, Tax Shield Vault, Cash Out History: fake numbers and do-nothing buttons removed; real CSV export; table crash fixed.
- Cash Out modal: confirmation added before bank and card payouts.
- Lead-to-Cash Funnel: invoice send needs an explicit confirm naming amount and email (client and edge function); "Contacted" now writes existing columns; lead names HTML-escaped in proposal/contract pages.
- Client Acquisition, Synergy Brain: invented stats and fake buttons removed or marked "not built".
- Digital Asset Store: orders read through the admin route; confirms before store setup and checkout; plans without a Stripe price marked "NOT SET UP".
- UGC Swarm / Growth Dashboard: mojibake repaired; inserts fixed (status/user_id); no placeholder video is ever saved or posted; every paid generation and public post asks first; browser auto-post off by default; server auto-post only when AUTO_POST_ENABLED="true"; open redirect in track-click closed; invented income claims removed from captions.
- Polymarket Markets: Gamma API parsing fixed (prices showed 0¢). Poly Script Trader is read-only and honest. polymarket-trade edge function: admin sign-in, POLYMARKET_TRADING_ENABLED kill switch (off by default), exact confirm and max bet.
- Agent Fleet, AI Education Hub, Settings: fake activity, fake "Connected" badges and hard-coded identity removed.

Tests: `node --test tests/*.test.mjs` 64/64 pass (new: polymarket-trade guard, placeholder checks). No npm install was run here, so `tsc`/`vite build` were not run; the Vercel preview build is the build check. Syntax transpile of every changed TS file: 0 diagnostics.

New env var names (set by the owner, values never in git): AUTO_POST_ENABLED, POLYMARKET_TRADING_ENABLED, POLYMARKET_MAX_BET_USDC, ADMIN_USER_IDS (also as a Supabase function secret), KLING_ACCESS_KEY / KLING_SECRET_KEY if paid video is kept. Remove VITE_KLING_API_KEY from Vercel if present (VITE_ values are public).

Edge functions changed (deploy separately, owner's yes): polymarket-trade, generate-lead-package.

Free / cheapest options for every paid piece: docs/FREE_ALTERNATIVES.md.

Rollback: close the PR or revert the merge commits; no database changes in this branch.

### Agents tab (Dec 28)
- New sidebar tab "Agents" (src/components/AgentsTab.tsx, content in src/lib/agentBlueprint.ts): one card per money method with its planned agents, schedule, free tools, what it shows on the dashboard and what needs the owner's yes; Ops Director card; setup steps; switch-on order.
- Every agent is labelled NOT RUNNING: nothing is scheduled yet. Job 8 (MT5) shows RETIRED.
- Approval Inbox reads pending_actions rows with status 'pending' and lets the owner Approve or Reject (confirm dialog, admin-only under RLS). Approving only records the decision; no agent exists yet to act on it. Bets, trades and crypto moves are never queued.
- No database, env or production change.

### Agents tab, v2 (Dec 28, owner's call)
- One worker agent per tab (15, in src/lib/agentBlueprint.ts TAB_AGENTS), plus Ops Director (monitor), Money Agent (bookkeeper: earned, cost, net per worker, real numbers only) and Research + Skills agent (daily ideas per worker from public sources, read-only on X; weekly skill update only where a tested change did better, with before/after and roll back).
- Ops Director flags: stalled (no run within cadence), last run failed, not earning (money worker, 3+ runs, $0 in 7 days), costs more than it earns.
- Skill files v1 for every agent: agents/skills/*.md. Live versions are meant to live in agent_skills (versioned, one active per agent).
- Migration supabase/migrations/20261228000000_agent_runs.sql (+ rollback) creates agent_runs (with cost_usd), agent_suggestions, agent_skills, admin-only read/update RLS; service role writes. NOT APPLIED: needs the owner's yes. Until then the tab shows every worker as not started.
- Not built yet: the scheduled runners that do each worker's job and write agent_runs. Page refreshes every minute.

### Sign-in recovery + agent tables (Dec 28)
- Agent tables created live in Supabase on the owner's yes (agent_runs, agent_suggestions, agent_skills; RLS on; admin read/update policies). Verified: RLS true on all three, 1/2/2 policies. Nothing else changed.
- Sign-in page: "Forgot password?" sends a Supabase reset link to the typed address (redirectTo = current site). After opening the link the app shows "Choose a new password" (supabase.auth.updateUser). Owner sets the password himself.
- Blocker found: Supabase Auth Site URL is http://localhost:3000 and the Redirect URLs list is empty, so any reset email currently points to localhost. Needs the owner's yes to set Site URL to the Ops Hub address and/or add the preview address to Redirect URLs.
