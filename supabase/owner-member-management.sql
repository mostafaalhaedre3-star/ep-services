-- EP Services: owner-only administration member management
-- Apply once in Supabase SQL Editor after public.admin_users already exists.
-- This migration deliberately does NOT select an owner automatically.
-- The owner must bootstrap their own Auth UID with the one-time SQL block below.

create table if not exists public.ep_admin_owner (
  singleton boolean primary key default true check (singleton is true),
  user_id uuid not null unique references auth.users(id) on delete restrict,
  created_at timestamptz not null default now()
);

alter table public.ep_admin_owner enable row level security;
revoke all on table public.ep_admin_owner from anon, authenticated;

create or replace function public.ep_is_owner()
returns boolean
language sql
stable
security definer
set search_path = pg_catalog
as $$
  select exists (
    select 1 from public.ep_admin_owner o
    where o.singleton is true and o.user_id = (select auth.uid())
  );
$$;
revoke all on function public.ep_is_owner() from public, anon, authenticated;
grant execute on function public.ep_is_owner() to authenticated;

-- The existing authenticated self-SELECT policy remains unchanged.
-- No browser role can write admin_users directly; only the owner RPCs can.
revoke insert, update, delete, truncate, references, trigger
  on table public.admin_users from public, anon, authenticated;
grant select on table public.admin_users to authenticated;

create or replace function public.ep_owner_list_members()
returns table (member_user_id uuid, email text, added_at timestamptz, is_owner boolean)
language plpgsql
security definer
set search_path = pg_catalog
as $$
begin
  if not exists (select 1 from public.ep_admin_owner o
                 where o.singleton is true and o.user_id = (select auth.uid())) then
    raise exception 'OWNER_ONLY' using errcode = '42501';
  end if;
  return query
    select au.user_id, coalesce(u.email, '')::text, au.created_at, (o.user_id is not null)
    from public.admin_users au
    left join auth.users u on u.id = au.user_id
    left join public.ep_admin_owner o on o.user_id = au.user_id
    order by (o.user_id is not null) desc, au.created_at asc;
end;
$$;

create or replace function public.ep_owner_add_member_by_email(p_email text)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog
as $$
declare
  target_user_id uuid;
  normalized_email text;
begin
  if not exists (select 1 from public.ep_admin_owner o
                 where o.singleton is true and o.user_id = (select auth.uid())) then
    raise exception 'OWNER_ONLY' using errcode = '42501';
  end if;
  normalized_email := lower(btrim(coalesce(p_email, '')));
  if normalized_email = '' or char_length(normalized_email) > 254 then
    raise exception 'INVALID_EMAIL' using errcode = '22023';
  end if;
  select u.id into target_user_id from auth.users u
  where lower(u.email) = normalized_email limit 1;
  if target_user_id is null then
    raise exception 'AUTH_ACCOUNT_NOT_FOUND' using errcode = 'P0002';
  end if;
  insert into public.admin_users(user_id) values (target_user_id)
  on conflict (user_id) do nothing;
  return target_user_id;
end;
$$;

create or replace function public.ep_owner_remove_member(p_user_id uuid)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog
as $$
declare
  deleted_count integer;
begin
  if not exists (select 1 from public.ep_admin_owner o
                 where o.singleton is true and o.user_id = (select auth.uid())) then
    raise exception 'OWNER_ONLY' using errcode = '42501';
  end if;
  if p_user_id is null or exists (
    select 1 from public.ep_admin_owner o
    where o.singleton is true and o.user_id = p_user_id
  ) then
    raise exception 'OWNER_CANNOT_BE_REMOVED' using errcode = '42501';
  end if;
  delete from public.admin_users au where au.user_id = p_user_id;
  get diagnostics deleted_count = row_count;
  return deleted_count > 0;
end;
$$;

revoke all on function public.ep_owner_list_members() from public, anon, authenticated;
revoke all on function public.ep_owner_add_member_by_email(text) from public, anon, authenticated;
revoke all on function public.ep_owner_remove_member(uuid) from public, anon, authenticated;
grant execute on function public.ep_owner_list_members() to authenticated;
grant execute on function public.ep_owner_add_member_by_email(text) to authenticated;
grant execute on function public.ep_owner_remove_member(uuid) to authenticated;

-- ONE-TIME OWNER BOOTSTRAP (run separately after the migration):
-- Replace YOUR_AUTH_USER_UUID with the owner's own UUID from
-- Supabase → Authentication → Users, then uncomment and run this block.
--
-- DO $bootstrap$
-- DECLARE owner_id uuid := 'YOUR_AUTH_USER_UUID'::uuid;
-- BEGIN
--   IF EXISTS (SELECT 1 FROM public.ep_admin_owner WHERE singleton IS TRUE) THEN
--     RAISE EXCEPTION 'OWNER_ALREADY_INITIALIZED';
--   END IF;
--   IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id = owner_id) THEN
--     RAISE EXCEPTION 'OWNER_AUTH_USER_NOT_FOUND';
--   END IF;
--   INSERT INTO public.ep_admin_owner(singleton, user_id) VALUES (TRUE, owner_id);
--   INSERT INTO public.admin_users(user_id) VALUES (owner_id)
--     ON CONFLICT (user_id) DO NOTHING;
-- END
-- $bootstrap$;
