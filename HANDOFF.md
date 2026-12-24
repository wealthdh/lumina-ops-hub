# HANDOFF: admin check on the Stripe payment-link route

Branch: `fix/stripe-route-admin-auth`. Status: **not merged, not deployed to production.**
A Vercel preview build may run for this branch; that is expected.

## What changed and why
Before: `POST /api/create-payment-links` (creates live Stripe products, prices and payment links)
and `GET /api/create-payment-links?action=orders` (returns recent orders) had no sign-in or admin
check, and sent `Access-Control-Allow-Origin: *`. Anyone on the internet could call them.

After: both actions require an administrator. Everyone else gets 401 (not signed in) or 403
(signed in but not an admin), and Stripe is never called.

## Files
- `api/_lib/admin-auth.js` (new): `requireAdmin()` helper. Accepts a Supabase access token
  (`Authorization: Bearer ...`) for a user listed in `ADMIN_USER_IDS` or `ADMIN_EMAILS`, or an
  `x-admin-secret` header equal to `ADMIN_API_SECRET` (for scripts, constant-time compare).
  Fails closed: if none of those env vars is set, every request is refused.
  Vercel does not deploy files under `api/_lib` as routes.
- `api/create-payment-links.js`: runs the admin check before any Stripe or orders work; wildcard
  CORS removed (same-origin calls need none; other origins only via `ADMIN_ALLOWED_ORIGINS`);
  orders `limit` clamped to 1-200.
- `src/components/DigitalAssetStore.tsx`: "Initialize store" now sends the signed-in user's
  access token.
- `tests/admin-auth.test.mjs`, `tests/create-payment-links.test.mjs`, `tests/stub-loader.mjs`:
  tests with stubbed Stripe/Supabase (no network, no real keys).
- `package.json`: `npm run test:security`.

## Env vars (names only) needed before deploying
- `ADMIN_USER_IDS`: comma-separated Supabase auth user ids allowed to use the route (set the
  owner's id). **Without it (or one of the two below) the route refuses everyone**, including
  the dashboard's "Initialize store" button.
- Optional: `ADMIN_EMAILS`, `ADMIN_API_SECRET`, `ADMIN_ALLOWED_ORIGINS`.
- Unchanged: `STRIPE_SECRET_KEY`, `SUPABASE_URL`/`VITE_SUPABASE_URL`, `SUPABASE_SERVICE_KEY`.

## Tests
`npm run test:security` (Node 22): 16 tests, all passing. Covers: no sign-in -> 401, bad token
-> 401, non-admin -> 403 for both actions with zero Stripe calls, admin allowed by id and by
email, admin secret, fail-closed when unconfigured, no wildcard CORS.
Not run: `tsc`/`vite build` (dependencies not installed in this environment); the TSX change is
a small header addition.

## Database changes made separately (already live in Supabase, not part of this PR)
On Dec 23, Row-Level Security was turned on for 13 tables and open-to-anyone policies were
removed from 12 tables in the Ops Hub Supabase project; owner-only policies replaced them.
The scheduled jobs (service key) and the signed-in dashboard were verified working afterwards.
A migration file recording those policies has not been added yet.

## Other findings
A wider security audit was done on Dec 23. Its open items are kept in the owner's private
handoff notes, not in this public repository.

## Known pre-existing bugs (unchanged)
- `mt5-sync`: writes an `updated_at` column that `ops_jobs` does not have (PATCH 400 every run).
- `process-queue`: `.single()` errors (PGRST116) when the queue is empty; use `.maybeSingle()`.

## Deploy status
Nothing merged or deployed to production. Set `ADMIN_USER_IDS` in Vercel before merging.
