-- EP Services table privileges
-- Run this in Supabase SQL Editor → New query to fix API permission denied errors.
-- RLS policies remain enabled and continue to restrict rows.

-- EP Services table privileges
-- RLS policies still enforce row-level access; these GRANTs only enable the
-- required operations for the corresponding Supabase API roles.

grant usage on schema public to anon, authenticated;

grant insert on table public.service_requests to anon, authenticated;
grant select, update on table public.service_requests to authenticated;

grant insert on table public.request_files to anon, authenticated;
grant select on table public.request_files to authenticated;

grant select on table public.admin_users to authenticated;

grant execute on function public.ep_request_folder_exists(text) to anon, authenticated;
