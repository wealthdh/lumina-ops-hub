-- Lets the MT5 bridge (signed in as the allowlisted owner, anon key + user session) upsert
-- its own MT5 trade income. Applied 2026-12-24. Rollback: drop the two policies.
create policy owner_insert_mt5_income on public.income_entries for insert to authenticated
  with check ((select auth.uid()) = user_id and source = 'mt5' and public.is_ops_admin());
create policy owner_update_mt5_income on public.income_entries for update to authenticated
  using ((select auth.uid()) = user_id and source = 'mt5' and public.is_ops_admin())
  with check ((select auth.uid()) = user_id and source = 'mt5' and public.is_ops_admin());
-- rollback:
-- drop policy if exists owner_insert_mt5_income on public.income_entries;
-- drop policy if exists owner_update_mt5_income on public.income_entries;
