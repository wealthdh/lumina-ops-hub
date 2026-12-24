-- Phase 2 security hardening for the Ops Hub Supabase project.
-- Applied manually in the SQL editor on 2026-12-24. Rollback: 20261224000000_phase2_security.rollback.sql
begin;

-- ── 1. Admin allowlist ──────────────────────────────────────────────────────
create table if not exists public.ops_admins (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.ops_admins enable row level security;  -- no policies: only service role / definer fn read it
insert into public.ops_admins (user_id) values ('0ce62691-721c-4eba-bf3e-052731d9839b') on conflict do nothing;

create or replace function public.is_ops_admin() returns boolean
language sql stable security definer set search_path = public, extensions, pg_temp as
$$ select exists (select 1 from public.ops_admins where user_id = auth.uid()) $$;

-- ── 2. Privileged (SECURITY DEFINER) functions: service role only by default ──
do $$
declare f record;
begin
  for f in
    select p.oid::regprocedure as sig
    from pg_proc p
    where p.pronamespace = 'public'::regnamespace and p.prosecdef
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', f.sig);
    execute format('grant execute on function %s to service_role', f.sig);
    execute format('alter function %s set search_path = public, extensions, pg_temp', f.sig);
  end loop;
end $$;

-- Browser-called functions, now with an explicit caller check.
create or replace function public.get_available_balance(p_user_id uuid) returns numeric
language sql stable security definer set search_path = public, extensions, pg_temp as $$
  select case when auth.role() = 'service_role' or p_user_id = auth.uid() then
    greatest(0,
      coalesce((select sum(amount) from income_entries where user_id = p_user_id), 0)
      - coalesce((select sum(amount) from cashout_transactions where user_id = p_user_id
                  and status in ('completed','processing','pending','needs_approval')), 0))
  else null end
$$;

create or replace function public.save_stable_snapshot() returns void
language plpgsql security definer set search_path = public, extensions, pg_temp as $$
begin
  if not (auth.role() = 'service_role' or public.is_ops_admin()) then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  update auto_runner_config set stable_config_snapshot = (
    select jsonb_agg(jsonb_build_object('id', id, 'display_name', display_name,
      'posting_weight', posting_weight, 'generation_weight', generation_weight, 'status', status))
    from hook_families where status != 'archived'
  ), stable_snapshot_at = now() where id = 'singleton';
end $$;

create or replace function public.update_hook_family_stats() returns void
language plpgsql security definer set search_path = public, extensions, pg_temp as $$
begin
  if not (auth.role() = 'service_role' or public.is_ops_admin()) then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  update public.hook_families hf set
    total_creatives = sub.n, posted_count = sub.posted, total_views = sub.views,
    total_clicks = sub.clicks, total_conversions = sub.conv, total_revenue = sub.rev,
    avg_ctr = sub.avg_ctr,
    cvr = case when sub.clicks > 0 then sub.conv::numeric / sub.clicks else 0 end,
    avg_hook_score = sub.hook, avg_roas = sub.roas,
    revenue_per_click = case when sub.clicks > 0 then sub.rev / sub.clicks else 0 end,
    updated_at = now()
  from (
    select hook_family, count(*) as n, count(*) filter (where status = 'posted') as posted,
      coalesce(sum(views),0) as views, coalesce(sum(clicks),0) as clicks,
      coalesce(sum(conversions),0) as conv, coalesce(sum(revenue_usd),0) as rev,
      coalesce(avg(ctr),0) as avg_ctr, coalesce(avg(hook_score),0) as hook, coalesce(avg(roas),0) as roas
    from public.ugc_creatives
    where status not in ('archived') and hook_family is not null
    group by hook_family
  ) sub where hf.id = sub.hook_family;
end $$;

-- create or replace keeps existing grants; reset them for the functions above.
revoke execute on function public.is_ops_admin() from public, anon;
grant  execute on function public.is_ops_admin() to authenticated, service_role;
revoke execute on function public.get_available_balance(uuid) from public, anon;
grant  execute on function public.get_available_balance(uuid) to authenticated, service_role;
revoke execute on function public.save_stable_snapshot() from public, anon;
grant  execute on function public.save_stable_snapshot() to authenticated, service_role;
revoke execute on function public.update_hook_family_stats() from public, anon;
grant  execute on function public.update_hook_family_stats() to authenticated, service_role;
grant  execute on function public.generate_cashout_2fa(text) to authenticated;  -- checks auth.uid() itself

-- ── 3. Table policies: shared tables only for allowlisted admins ────────────
drop policy if exists auth_read_distribution_log on public.distribution_log;
create policy admin_read_distribution_log on public.distribution_log for select to authenticated using (public.is_ops_admin());

drop policy if exists auth_read_hook_families on public.hook_families;
create policy admin_read_hook_families on public.hook_families for select to authenticated using (public.is_ops_admin());

drop policy if exists "auth read pending" on public.pending_actions;
drop policy if exists "auth update pending" on public.pending_actions;
create policy admin_read_pending on public.pending_actions for select to authenticated using (public.is_ops_admin());
create policy admin_update_pending on public.pending_actions for update to authenticated using (public.is_ops_admin()) with check (public.is_ops_admin());

drop policy if exists auth_all_rollback_snapshots on public.rollback_snapshots;
create policy admin_all_rollback_snapshots on public.rollback_snapshots for all to authenticated using (public.is_ops_admin()) with check (public.is_ops_admin());

drop policy if exists auth_all_template_rules on public.template_allocation_rules;
create policy admin_all_template_rules on public.template_allocation_rules for all to authenticated using (public.is_ops_admin()) with check (public.is_ops_admin());

drop policy if exists auth_rw_config on public.auto_runner_config;
create policy admin_rw_config on public.auto_runner_config for all to authenticated using (public.is_ops_admin()) with check (public.is_ops_admin());

drop policy if exists authenticated_read_own on public.income_entries;
create policy owner_read_income_entries on public.income_entries for select to authenticated using ((select auth.uid()) = user_id);

-- ── 4. Storage ─────────────────────────────────────────────────────────────
-- ugc-videos: public URLs keep working (public bucket); uploads only via the server (service role).
drop policy if exists "Service insert ugc-videos" on storage.objects;
drop policy if exists "Service update ugc-videos" on storage.objects;
drop policy if exists "Public read ugc-videos" on storage.objects;   -- stops anonymous listing; public file URLs still work
-- lead-documents: private; admins can read (and create signed links) when signed in.
update storage.buckets set public = false where id = 'lead-documents';
drop policy if exists admin_read_lead_documents on storage.objects;
create policy admin_read_lead_documents on storage.objects for select to authenticated
  using (bucket_id = 'lead-documents' and public.is_ops_admin());

commit;
