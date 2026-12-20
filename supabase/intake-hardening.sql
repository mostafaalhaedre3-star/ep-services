-- EP Services intake policy hardening
-- Run once in Supabase SQL Editor after the initial schema.sql migration.

create or replace function public.ep_request_folder_exists(folder text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select case
    when folder ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    then exists (
      select 1
      from public.service_requests r
      where r.id = folder::uuid
        and r.status = 'new'
        and r.admin_notes is null
        and r.whatsapp_opened_at is null
    )
    else false
  end;
$$;

revoke all on function public.ep_request_folder_exists(text) from public;
grant execute on function public.ep_request_folder_exists(text) to anon, authenticated;

drop policy if exists "Visitors can add file metadata" on public.request_files;
create policy "Visitors can add file metadata"
  on public.request_files for insert to anon, authenticated
  with check (
    public.ep_request_folder_exists(request_id::text)
    and storage_path like request_id::text || '/%'
  );

drop policy if exists "Visitors can upload request files" on storage.objects;
create policy "Visitors can upload request files"
  on storage.objects for insert to anon, authenticated
  with check (
    bucket_id = 'ep-request-files'
    and public.ep_request_folder_exists((storage.foldername(name))[1])
  );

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
