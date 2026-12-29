-- Ops Hub job list swap (Dec 28, 2026). WRITTEN, NOT RUN.
-- Run only on the owner's yes, in the Supabase SQL editor. The Ops Hub database is
-- shared with the live site, so running this changes the live job list too.
--
-- 1. The five jobs that overlap the separate X Income command center are marked
--    'killed' (not deleted), so their income history and tasks are kept.
-- 2. Six new market/data jobs are added as 'pending' for every user who has jobs,
--    skipping any that already exist by name.
-- Rollback: 20261228000100_ops_jobs_swap_x_income_overlap.rollback.sql

BEGIN;

-- Remember the previous status so the rollback can restore it exactly.
CREATE TABLE IF NOT EXISTS ops_jobs_swap_20261228 (
  job_id     UUID PRIMARY KEY,
  old_status TEXT NOT NULL
);
-- Bookkeeping only: no policies, so the app's users can't read or change it.
ALTER TABLE ops_jobs_swap_20261228 ENABLE ROW LEVEL SECURITY;

WITH cut AS (
  SELECT id, status FROM ops_jobs
  WHERE status <> 'killed'
    AND (name ILIKE '%UGC Factory%'
      OR name ILIKE '%AI Consulting%'
      OR name ILIKE '%SEO Content Swarm%'
      OR name ILIKE '%Vibe-Code%'
      OR name ILIKE '%Client Acquisition Funnel%'
      OR name ILIKE '%Lead-to-Cash Funnel%')
)
INSERT INTO ops_jobs_swap_20261228 (job_id, old_status)
SELECT id, status FROM cut
ON CONFLICT (job_id) DO NOTHING;

UPDATE ops_jobs SET status = 'killed', last_activity = now()
WHERE id IN (SELECT job_id FROM ops_jobs_swap_20261228);

-- Earnings shown on the dashboard come only from logged income, so the numeric
-- columns start at 0.
INSERT INTO ops_jobs (name, category, status, user_id)
SELECT n.name, n.category, 'pending', u.user_id
FROM (SELECT DISTINCT user_id FROM ops_jobs) u
CROSS JOIN (VALUES
  ('Edge Report',                      'content'),
  ('Copy-Trader Signals (paper only)', 'trading'),
  ('Synergy Brain (vault research)',   'consulting'),
  ('News-to-Odds Alerts',              'trading'),
  ('Funding-Rate Monitor',             'crypto'),
  ('Market Data Feed',                 'arbitrage')
) AS n(name, category)
WHERE NOT EXISTS (
  SELECT 1 FROM ops_jobs j WHERE j.user_id = u.user_id AND j.name = n.name
);

COMMIT;
