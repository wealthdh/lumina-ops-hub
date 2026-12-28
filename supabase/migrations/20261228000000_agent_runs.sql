-- Agent runs and research suggestions for the Agents tab.
-- NOT APPLIED. Run only with the owner's yes. Agents (server side, service role) write;
-- the owner (admin) reads and can mark suggestions adopted or dismissed.

create table if not exists public.agent_runs (
  id            uuid primary key default gen_random_uuid(),
  agent_id      text        not null,          -- matches TAB_AGENTS[].id in src/lib/agentBlueprint.ts
  started_at    timestamptz not null default now(),
  finished_at   timestamptz,
  status        text        not null default 'ok' check (status in ('ok','failed','skipped')),
  summary       text,                          -- one line: what it did
  items_done    integer     not null default 0, -- e.g. leads added, drafts written, markets scanned
  revenue_usd   numeric(12,2) not null default 0, -- only money confirmed by a real source (Stripe, logged income)
  waiting_on_owner integer  not null default 0, -- approvals it queued in pending_actions
  details       jsonb       not null default '{}'::jsonb
);
create index if not exists agent_runs_agent_started_idx on public.agent_runs (agent_id, started_at desc);

create table if not exists public.agent_suggestions (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  agent_id    text not null,                   -- which worker the idea is for
  idea        text not null,                   -- plain-language improvement
  source      text,                            -- where it came from (e.g. a public X post, by author handle)
  status      text not null default 'new' check (status in ('new','adopted','dismissed')),
  reviewed_at timestamptz
);
create index if not exists agent_suggestions_agent_idx on public.agent_suggestions (agent_id, created_at desc);

alter table public.agent_runs enable row level security;
alter table public.agent_suggestions enable row level security;

create policy admin_read_agent_runs on public.agent_runs
  for select to authenticated using (public.is_ops_admin());
create policy admin_read_agent_suggestions on public.agent_suggestions
  for select to authenticated using (public.is_ops_admin());
create policy admin_review_agent_suggestions on public.agent_suggestions
  for update to authenticated using (public.is_ops_admin()) with check (public.is_ops_admin());
-- Inserts come only from server agents using the service role (bypasses RLS).

-- Money Agent: what each run cost (paid tools, API use). Real numbers only.
alter table public.agent_runs add column if not exists cost_usd numeric(12,2) not null default 0;

-- Skills: one playbook per worker, versioned. The Research + Skills agent adds a new
-- version only when a tested change did better on real numbers; the old version stays
-- so the owner can roll back from the dashboard.
create table if not exists public.agent_skills (
  id          uuid primary key default gen_random_uuid(),
  agent_id    text not null,
  version     integer not null,
  content     text not null,                -- the playbook (markdown)
  change_note text,                         -- what changed and why
  evidence    text,                         -- the before/after numbers that justified it
  active      boolean not null default false,
  created_at  timestamptz not null default now(),
  unique (agent_id, version)
);
create unique index if not exists agent_skills_one_active on public.agent_skills (agent_id) where active;
alter table public.agent_skills enable row level security;
create policy admin_read_agent_skills on public.agent_skills
  for select to authenticated using (public.is_ops_admin());
create policy admin_rollback_agent_skills on public.agent_skills
  for update to authenticated using (public.is_ops_admin()) with check (public.is_ops_admin());
