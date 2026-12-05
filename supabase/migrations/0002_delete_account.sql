-- Account deletion from inside the app (Google Play requirement; see /support#delete).
-- Deleting the auth user cascades to profiles -> memberships; tasks keep their team but
-- created_by / completed_by / assignee_id become null (FKs are ON DELETE SET NULL).
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = public, auth as $$
declare me uuid := auth.uid();
declare my_teams uuid[];
begin
  if me is null then raise exception 'Not signed in'; end if;
  select coalesce(array_agg(team_id), '{}') into my_teams from memberships where user_id = me;
  delete from auth.users where id = me;
  -- Remove teams that now have no members (and, by cascade, their tasks).
  delete from teams t where t.id = any(my_teams)
    and not exists (select 1 from memberships m where m.team_id = t.id);
end $$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
