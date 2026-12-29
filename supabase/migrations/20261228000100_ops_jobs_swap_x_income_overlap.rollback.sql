-- Rollback for 20261228000100_ops_jobs_swap_x_income_overlap.sql. WRITTEN, NOT RUN.
BEGIN;

UPDATE ops_jobs j SET status = s.old_status
FROM ops_jobs_swap_20261228 s
WHERE j.id = s.job_id;

-- Removes the six new jobs only if nothing has been logged against them.
DELETE FROM ops_jobs j
WHERE j.name IN ('Edge Report', 'Copy-Trader Signals (paper only)', 'Synergy Brain (vault research)',
                 'News-to-Odds Alerts', 'Funding-Rate Monitor', 'Market Data Feed')
  AND NOT EXISTS (SELECT 1 FROM income_entries i WHERE i.job_id = j.id::text);

DROP TABLE IF EXISTS ops_jobs_swap_20261228;

COMMIT;
