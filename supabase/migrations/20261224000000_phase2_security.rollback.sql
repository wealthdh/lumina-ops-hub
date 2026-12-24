-- Rollback for 20261224000000_phase2_security.sql (restores the previous, less secure state).
-- Run only if the Phase 2 change breaks something; re-apply the forward file afterwards.
begin;
-- Storage
update storage.buckets set public = true where id = 'lead-documents';
drop policy if exists admin_read_lead_documents on storage.objects;
create policy "Public read ugc-videos"   on storage.objects for select to public using (bucket_id = 'ugc-videos');
create policy "Service insert ugc-videos" on storage.objects for insert to public with check (bucket_id = 'ugc-videos');
create policy "Service update ugc-videos" on storage.objects for update to public using (bucket_id = 'ugc-videos');
-- Table policies
drop policy if exists admin_read_distribution_log on public.distribution_log;
create policy auth_read_distribution_log on public.distribution_log for select to authenticated using (true);
drop policy if exists admin_read_hook_families on public.hook_families;
create policy auth_read_hook_families on public.hook_families for select to authenticated using (true);
drop policy if exists admin_read_pending on public.pending_actions;
drop policy if exists admin_update_pending on public.pending_actions;
create policy "auth read pending"   on public.pending_actions for select to authenticated using (true);
create policy "auth update pending" on public.pending_actions for update to authenticated using (true);
drop policy if exists admin_all_rollback_snapshots on public.rollback_snapshots;
create policy auth_all_rollback_snapshots on public.rollback_snapshots for all to authenticated using (true) with check (true);
drop policy if exists admin_all_template_rules on public.template_allocation_rules;
create policy auth_all_template_rules on public.template_allocation_rules for all to authenticated using (true) with check (true);
drop policy if exists admin_rw_config on public.auto_runner_config;
create policy auth_rw_config on public.auto_runner_config for all to public using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
drop policy if exists owner_read_income_entries on public.income_entries;
create policy authenticated_read_own on public.income_entries for select to authenticated using (true);
-- Functions: restore default EXECUTE for everyone (function bodies keep the added caller checks,
-- which only refuse non-owners; restore the old bodies from git history if needed).
do $$
declare f record;
begin
  for f in select p.oid::regprocedure as sig from pg_proc p
           where p.pronamespace = 'public'::regnamespace and p.prosecdef
  loop
    execute format('grant execute on function %s to public, anon, authenticated', f.sig);
  end loop;
end $$;
-- The ops_admins table and is_ops_admin() are left in place (harmless).
commit;

-- Also roll back 20261224000100_mt5_bridge_income_policy.sql:
-- drop policy if exists owner_insert_mt5_income on public.income_entries;
-- drop policy if exists owner_update_mt5_income on public.income_entries;
