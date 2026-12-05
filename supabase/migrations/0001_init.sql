-- Team To-Do — initial schema, RLS and realtime (see CLAUDE.md §4)
create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- tables
create table public.profiles (
  id          uuid primary key references auth.users on delete cascade,
  name        text not null default '',
  avatar_url  text,
  color       text not null default '#4F46E5',
  created_at  timestamptz not null default now()
);

create table public.teams (
  id           uuid primary key default gen_random_uuid(),
  name         text not null check (length(trim(name)) between 1 and 60),
  invite_code  text not null unique default upper(substr(encode(gen_random_bytes(6), 'hex'), 1, 8)),
  created_by   uuid references public.profiles on delete set null,
  created_at   timestamptz not null default now()
);

create table public.memberships (
  team_id    uuid not null references public.teams on delete cascade,
  user_id    uuid not null references public.profiles on delete cascade,
  role       text not null default 'member' check (role in ('owner', 'member')),
  joined_at  timestamptz not null default now(),
  primary key (team_id, user_id)
);
create index memberships_user_idx on public.memberships (user_id);

create table public.tasks (
  id            uuid primary key default gen_random_uuid(),
  team_id       uuid not null references public.teams on delete cascade,
  title         text not null check (length(trim(title)) between 1 and 200),
  notes         text,
  due_date      date,
  due_time      time,
  assignee_id   uuid references public.profiles on delete set null,
  status        text not null default 'open' check (status in ('open', 'done')),
  completed_at  timestamptz,
  completed_by  uuid references public.profiles on delete set null,
  created_by    uuid references public.profiles on delete set null default auth.uid(),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  sort_order    double precision not null default extract(epoch from now()) * 1000
);
create index tasks_team_status_due_idx on public.tasks (team_id, status, due_date);
create index tasks_assignee_idx on public.tasks (assignee_id) where status = 'open';

-- ---------------------------------------------------------------- helpers
create or replace function public.is_member(t uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from memberships where team_id = t and user_id = auth.uid());
$$;

create or replace function public.is_owner(t uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from memberships where team_id = t and user_id = auth.uid() and role = 'owner');
$$;

-- New auth user -> profile with a stable avatar colour.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare palette text[] := array['#4F46E5','#0369A1','#047857','#B45309','#BE185D','#7C3AED','#B91C1C','#0F766E'];
begin
  insert into profiles (id, name, avatar_url, color)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data ->> 'avatar_url',
    palette[1 + (abs(hashtext(new.id::text)) % array_length(palette, 1))]
  );
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Keep updated_at / completed_* honest no matter which client writes.
create or replace function public.tasks_before_write() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  if tg_op = 'INSERT' then
    new.created_by := coalesce(auth.uid(), new.created_by);
  end if;
  if new.status = 'done' and (tg_op = 'INSERT' or old.status <> 'done') then
    new.completed_at := now();
    new.completed_by := auth.uid();
  elsif new.status = 'open' then
    new.completed_at := null;
    new.completed_by := null;
  end if;
  if new.assignee_id is not null and not exists (
    select 1 from memberships where team_id = new.team_id and user_id = new.assignee_id
  ) then
    raise exception 'Assignee must be a member of the team';
  end if;
  return new;
end $$;

create trigger tasks_before_write before insert or update on public.tasks
  for each row execute function public.tasks_before_write();

-- Unassign tasks when someone leaves or is removed.
create or replace function public.memberships_after_delete() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update tasks set assignee_id = null where team_id = old.team_id and assignee_id = old.user_id;
  return old;
end $$;

create trigger memberships_after_delete after delete on public.memberships
  for each row execute function public.memberships_after_delete();

-- ---------------------------------------------------------------- RPCs
create or replace function public.create_team(team_name text) returns public.teams
language plpgsql security definer set search_path = public as $$
declare t teams;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  insert into teams (name, created_by) values (trim(team_name), auth.uid()) returning * into t;
  insert into memberships (team_id, user_id, role) values (t.id, auth.uid(), 'owner');
  return t;
end $$;

create or replace function public.join_team(code text) returns public.teams
language plpgsql security definer set search_path = public as $$
declare t teams;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  select * into t from teams where invite_code = upper(trim(code));
  if t.id is null then raise exception 'No team found with that code'; end if;
  insert into memberships (team_id, user_id) values (t.id, auth.uid()) on conflict do nothing;
  return t;
end $$;

revoke all on function public.create_team(text), public.join_team(text) from public, anon;
grant execute on function public.create_team(text), public.join_team(text) to authenticated;

-- ---------------------------------------------------------------- RLS
alter table public.profiles    enable row level security;
alter table public.teams       enable row level security;
alter table public.memberships enable row level security;
alter table public.tasks       enable row level security;

create policy "profiles: self or teammates" on public.profiles for select to authenticated using (
  id = auth.uid() or exists (
    select 1 from memberships a join memberships b on a.team_id = b.team_id
    where a.user_id = auth.uid() and b.user_id = profiles.id
  )
);
create policy "profiles: update self" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

create policy "teams: members read" on public.teams for select to authenticated using (public.is_member(id));
create policy "teams: owners update" on public.teams for update to authenticated using (public.is_owner(id));

create policy "memberships: members read" on public.memberships for select to authenticated using (public.is_member(team_id));
-- Inserts only happen through create_team / join_team (security definer).
create policy "memberships: leave or owner removes" on public.memberships for delete to authenticated
  using (user_id = auth.uid() or public.is_owner(team_id));

create policy "tasks: members read"   on public.tasks for select to authenticated using (public.is_member(team_id));
create policy "tasks: members insert" on public.tasks for insert to authenticated with check (public.is_member(team_id));
create policy "tasks: members update" on public.tasks for update to authenticated
  using (public.is_member(team_id)) with check (public.is_member(team_id));
create policy "tasks: members delete" on public.tasks for delete to authenticated using (public.is_member(team_id));

-- ---------------------------------------------------------------- realtime
alter table public.tasks replica identity full;
alter table public.memberships replica identity full;
alter publication supabase_realtime add table public.tasks, public.memberships;
