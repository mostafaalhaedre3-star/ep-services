-- EP Services: simple sequential request numbers
-- Run once in Supabase SQL Editor.
alter table public.service_requests
  add column if not exists request_number bigint generated always as identity;

create unique index if not exists service_requests_request_number_uidx
  on public.service_requests (request_number);

create or replace function public.ep_get_request_number(p_request_id uuid)
returns bigint
language sql
security definer
set search_path = public, pg_temp
as $$
  select request_number
  from public.service_requests
  where id = p_request_id
  limit 1;
$$;

revoke all on function public.ep_get_request_number(uuid) from public;
grant execute on function public.ep_get_request_number(uuid) to anon, authenticated;
