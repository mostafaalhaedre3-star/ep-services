-- EP Services / Supabase foundation
-- Apply this file in Supabase SQL Editor after creating a project.
-- Security model: anonymous visitors may create requests and upload files,
-- but cannot read requests or list/download private files. Only users explicitly
-- listed in public.admin_users can access the admin data.

create extension if not exists pgcrypto;

create table if not exists public.service_requests (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  customer_name text not null check (char_length(customer_name) between 2 and 100),
  phone text not null check (char_length(phone) between 8 and 20),
  email text check (email is null or char_length(email) <= 120),
  service_type text not null check (service_type in ('reports','projects','sim','courses')),
  academic_specialization text not null check (char_length(academic_specialization) between 2 and 120),
  request_title text not null check (char_length(request_title) between 2 and 160),
  description text not null check (char_length(description) between 5 and 3000),
  software text check (software is null or char_length(software) <= 160),
  deadline date,
  status text not null default 'new'
    check (status in ('new','reviewing','waiting_customer','accepted','in_progress','completed','rejected')),
  admin_notes text,
  whatsapp_opened_at timestamptz
);

create table if not exists public.request_files (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.service_requests(id) on delete cascade,
  storage_path text not null unique,
  original_name text not null check (char_length(original_name) between 1 and 255),
  mime_type text,
  size_bytes bigint not null check (size_bytes > 0 and size_bytes <= 20971520),
  created_at timestamptz not null default now()
);

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists service_requests_created_at_idx
  on public.service_requests (created_at desc);
create index if not exists service_requests_status_idx
  on public.service_requests (status);
create index if not exists request_files_request_id_idx
  on public.request_files (request_id);

alter table public.service_requests enable row level security;
alter table public.request_files enable row level security;
alter table public.admin_users enable row level security;

-- Admin identity lookup: users can only see their own membership row.
drop policy if exists "Admins can read own membership" on public.admin_users;
create policy "Admins can read own membership"
  on public.admin_users for select to authenticated
  using (user_id = (select auth.uid()));

-- Public request intake: insert only. No anonymous read/update/delete.
drop policy if exists "Visitors can submit service requests" on public.service_requests;
create policy "Visitors can submit service requests"
  on public.service_requests for insert to anon, authenticated
  with check (
    status = 'new'
    and admin_notes is null
    and whatsapp_opened_at is null
  );

-- Admins can view and update requests. Status/notes are managed in dashboard.
drop policy if exists "Admins can view service requests" on public.service_requests;
create policy "Admins can view service requests"
  on public.service_requests for select to authenticated
  using (exists (
    select 1 from public.admin_users au where au.user_id = (select auth.uid())
  ));

drop policy if exists "Admins can update service requests" on public.service_requests;
create policy "Admins can update service requests"
  on public.service_requests for update to authenticated
  using (exists (
    select 1 from public.admin_users au where au.user_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.admin_users au where au.user_id = (select auth.uid())
  ));

-- A narrowly scoped SECURITY DEFINER helper lets storage policies verify
-- that an upload belongs to a newly-created request without exposing request rows.
create or replace function public.ep_request_folder_exists(folder text)
returns boolean
language sql
stable
security definer
set search_path = public
as $
  select case
    when folder ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}

drop policy if exists "Admins can view file metadata" on public.request_files;
create policy "Admins can view file metadata"
  on public.request_files for select to authenticated
  using (exists (
    select 1 from public.admin_users au where au.user_id = (select auth.uid())
  ));

-- Private bucket. Maximum file size is 20 MiB; MIME allow-list mirrors the website.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'ep-request-files',
  'ep-request-files',
  false,
  20971520,
  array[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/zip',
    'application/x-rar-compressed',
    'application/vnd.rar',
    'image/jpeg',
    'image/png',
    'image/gif',
    'image/webp'
  ]
)
on conflict (id) do update set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Visitors may upload only into a UUID folder for an existing new request.
-- The bucket is private; public users cannot read, update, or delete objects.
drop policy if exists "Visitors can upload request files" on storage.objects;
create policy "Visitors can upload request files"
  on storage.objects for insert to anon, authenticated
  with check (
    bucket_id = 'ep-request-files'
    and public.ep_request_folder_exists((storage.foldername(name))[1])
  );

drop policy if exists "Admins can read request files" on storage.objects;
create policy "Admins can read request files"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'ep-request-files'
    and exists (
      select 1 from public.admin_users au where au.user_id = (select auth.uid())
    )
  );

-- IMPORTANT: after creating your own account in Supabase Auth, run this once
-- in SQL Editor using your actual Auth user UUID:
-- insert into public.admin_users (user_id) values ('YOUR-AUTH-USER-UUID');
-- Never put a service_role key in website code or GitHub.

    then exists (
      select 1 from public.service_requests r
      where r.id = folder::uuid and r.status = 'new'
        and r.admin_notes is null and r.whatsapp_opened_at is null
    )
    else false
  end;
$;
revoke all on function public.ep_request_folder_exists(text) from public;
grant execute on function public.ep_request_folder_exists(text) to anon, authenticated;

-- File metadata: visitors can attach files only under their new request UUID.
-- Only admins can read metadata. Storage objects remain private.
drop policy if exists "Visitors can add file metadata" on public.request_files;
create policy "Visitors can add file metadata"
  on public.request_files for insert to anon, authenticated
  with check (
    public.ep_request_folder_exists(request_id::text)
    and storage_path like request_id::text || '/%'
  );

drop policy if exists "Admins can view file metadata" on public.request_files;
create policy "Admins can view file metadata"
  on public.request_files for select to authenticated
  using (exists (
    select 1 from public.admin_users au where au.user_id = (select auth.uid())
  ));

-- Private bucket. Maximum file size is 20 MiB; MIME allow-list mirrors the website.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'ep-request-files',
  'ep-request-files',
  false,
  20971520,
  array[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/zip',
    'application/x-rar-compressed',
    'application/vnd.rar',
    'image/jpeg',
    'image/png',
    'image/gif',
    'image/webp'
  ]
)
on conflict (id) do update set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Visitors may upload into a UUID-named request folder only.
-- The bucket is private; public users cannot read, update, or delete objects.
drop policy if exists "Visitors can upload request files" on storage.objects;
create policy "Visitors can upload request files"
  on storage.objects for insert to anon, authenticated
  with check (
    bucket_id = 'ep-request-files'
    and (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
  );

drop policy if exists "Admins can read request files" on storage.objects;
create policy "Admins can read request files"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'ep-request-files'
    and exists (
      select 1 from public.admin_users au where au.user_id = (select auth.uid())
    )
  );

-- IMPORTANT: after creating your own account in Supabase Auth, run this once
-- in SQL Editor using your actual Auth user UUID:
-- insert into public.admin_users (user_id) values ('YOUR-AUTH-USER-UUID');
-- Never put a service_role key in website code or GitHub.
