-- X Income command center: the owner's own progress on each income idea.
-- NOT APPLIED. Run only with the owner's yes. Until then the app keeps these ticks in
-- the browser (localStorage key x-income-lab-progress-v1).
-- Agents of this center reuse agent_runs, agent_suggestions and agent_skills
-- (20261228000000_agent_runs.sql) with agent ids that start with "x-", and queue
-- approvals in pending_actions with an action_type that starts with "x_".

create table if not exists public.x_income_progress (
  idea_id     text        not null,              -- matches INCOME_IDEAS[].id in src/income/ideas.ts
  item_kind   text        not null check (item_kind in ('status','step','signup')),
  item_key    text        not null,              -- step index, sign-up site name, or 'status'
  value       text        not null,              -- 'done' / 'not-done', or a status: not-started, in-progress, live, paused
  updated_at  timestamptz not null default now(),
  primary key (idea_id, item_kind, item_key)
);

alter table public.x_income_progress enable row level security;

create policy admin_read_x_income_progress on public.x_income_progress
  for select to authenticated using (public.is_ops_admin());
create policy admin_write_x_income_progress on public.x_income_progress
  for insert to authenticated with check (public.is_ops_admin());
create policy admin_update_x_income_progress on public.x_income_progress
  for update to authenticated using (public.is_ops_admin()) with check (public.is_ops_admin());
