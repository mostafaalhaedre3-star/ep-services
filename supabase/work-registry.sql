-- EP Services: private work registry foundation
-- Apply AFTER schema.sql, intake-hardening.sql, and ready-reports.sql.
-- This migration creates private admin-managed records only.
-- It does NOT publish a verification endpoint or expose registry data publicly.

create extension if not exists pgcrypto;

create table if not exists public.work_registry (
  id uuid primary key default gen_random_uuid(),
  registry_number bigint generated always as identity unique,
  service_request_id uuid references public.service_requests(id) on delete set null,
  title text not null check (char_length(title) between 3 and 240),
  work_type text not null check (work_type in ('report','research','graduation_project','engineering_design','simulation','other')),
  discipline text not null default '' check (char_length(discipline) <= 160),
  language text not null default 'Arabic' check (language in ('Arabic','English','Both','Other')),
  abstract text not null default '' check (char_length(abstract) <= 5000),
  status text not null default 'draft' check (status in ('draft','under_review','registered','disputed','withdrawn')),
  submitter_name text not null default '' check (char_length(submitter_name) <= 200),
  submitter_contact text not null default '' check (char_length(submitter_contact) <= 200),
  author_attribution_private text not null default '' check (char_length(author_attribution_private) <= 2000),
  rights_holder_private text not null default '' check (char_length(rights_holder_private) <= 2000),
  public_author_label text check (public_author_label is null or char_length(public_author_label) <= 200),
  public_summary text check (public_summary is null or char_length(public_summary) <= 1200),
  is_public boolean not null default false,
  public_token text unique default encode(gen_random_bytes(32), 'hex'),
  consent_status text not null default 'not_requested' check (consent_status in ('not_requested','pending','granted','revoked')),
  consent_scope text not null default '' check (char_length(consent_scope) <= 2000),
  consent_recorded_at timestamptz,
  registered_at timestamptz,
  registered_by uuid references auth.users(id) on delete set null,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint public_work_requires_consent check (
    not is_public or (consent_status = 'granted' and consent_recorded_at is not null)
  )
);

create table if not exists public.work_registry_versions (
  id uuid primary key default gen_random_uuid(),
  work_id uuid not null references public.work_registry(id) on delete cascade,
  version_number integer not null check (version_number between 1 and 10000),
  version_label text not null default '' check (char_length(version_label) <= 160),
  change_summary text not null default '' check (char_length(change_summary) <= 3000),
  storage_path text not null unique check (char_length(storage_path) between 1 and 500),
  original_file_name text not null check (char_length(original_file_name) between 1 and 255),
  mime_type text not null default 'application/octet-stream' check (char_length(mime_type) <= 160),
  size_bytes bigint not null check (size_bytes > 0 and size_bytes <= 104857600),
  sha256_hex text check (sha256_hex is null or sha256_hex ~ '^[0-9a-f]{64}$'),
  recorded_by uuid references auth.users(id) on delete set null,
  recorded_at timestamptz not null default now(),
  unique (work_id, version_number)
);

create table if not exists public.work_registry_events (
  id uuid primary key default gen_random_uuid(),
  work_id uuid not null references public.work_registry(id) on delete cascade,
  event_type text not null check (event_type in ('created','submitted_for_review','registered','version_added','consent_granted','consent_revoked','published','unpublished','disputed','dispute_resolved','withdrawn','corrected')),
  details jsonb not null default '{}'::jsonb check (pg_column_size(details) <= 8192),
  actor_id uuid references auth.users(id) on delete set null,
  occurred_at timestamptz not null default now()
);

create table if not exists public.work_registry_consents (
  id uuid primary key default gen_random_uuid(),
  work_id uuid not null references public.work_registry(id) on delete cascade,
  consenting_party text not null check (char_length(consenting_party) between 2 and 200),
  relationship_to_work text not null default '' check (char_length(relationship_to_work) <= 160),
  scope text not null check (char_length(scope) between 5 and 2000),
  approved_public_fields text[] not null default array[]::text[],
  evidence_storage_path text check (evidence_storage_path is null or char_length(evidence_storage_path) <= 500),
  recorded_by uuid references auth.users(id) on delete set null,
  recorded_at timestamptz not null default now(),
  revoked_at timestamptz,
  revocation_reason text check (revocation_reason is null or char_length(revocation_reason) <= 1000)
);

create table if not exists public.rights_reports (
  id uuid primary key default gen_random_uuid(),
  case_number bigint generated always as identity unique,
  work_id uuid references public.work_registry(id) on delete set null,
  referenced_work_number bigint,
  reporter_name text not null check (char_length(reporter_name) between 2 and 200),
  reporter_contact text not null check (char_length(reporter_contact) between 5 and 200),
  reporter_relationship text not null default '' check (char_length(reporter_relationship) <= 160),
  concern_description text not null check (char_length(concern_description) between 20 and 5000),
  evidence_storage_path text check (evidence_storage_path is null or char_length(evidence_storage_path) <= 500),
  status text not null default 'received' check (status in ('received','reviewing','need_information','resolved','dismissed','closed')),
  admin_notes text not null default '' check (char_length(admin_notes) <= 5000),
  outcome_summary text not null default '' check (char_length(outcome_summary) <= 2000),
  reviewed_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists work_registry_created_at_idx
  on public.work_registry (created_at desc);
create index if not exists work_registry_service_request_idx
  on public.work_registry (service_request_id);
create index if not exists work_registry_public_token_idx
  on public.work_registry (public_token) where is_public = true;
create index if not exists work_registry_versions_work_idx
  on public.work_registry_versions (work_id, version_number desc);
create index if not exists work_registry_events_work_idx
  on public.work_registry_events (work_id, occurred_at desc);
create index if not exists work_registry_consents_work_idx
  on public.work_registry_consents (work_id, recorded_at desc);
create index if not exists rights_reports_created_at_idx
  on public.rights_reports (created_at desc);
create index if not exists rights_reports_status_idx
  on public.rights_reports (status);

alter table public.work_registry enable row level security;
alter table public.work_registry_versions enable row level security;
alter table public.work_registry_events enable row level security;
alter table public.work_registry_consents enable row level security;
alter table public.rights_reports enable row level security;

-- No anonymous policies are created. Public verification must later use a
-- narrowly scoped server-side function/Edge Function, never direct table reads.
drop policy if exists "Registry admins manage works" on public.work_registry;
create policy "Registry admins manage works"
  on public.work_registry for all to authenticated
  using (exists (select 1 from public.admin_users au where au.user_id = (select auth.uid())))
  with check (exists (select 1 from public.admin_users au where au.user_id = (select auth.uid())));

drop policy if exists "Registry admins read versions" on public.work_registry_versions;
create policy "Registry admins read versions"
  on public.work_registry_versions for select to authenticated
  using (exists (select 1 from public.admin_users au where au.user_id = (select auth.uid())));
drop policy if exists "Registry admins add versions" on public.work_registry_versions;
create policy "Registry admins add versions"
  on public.work_registry_versions for insert to authenticated
  with check (exists (select 1 from public.admin_users au where au.user_id = (select auth.uid())));

drop policy if exists "Registry admins read events" on public.work_registry_events;
create policy "Registry admins read events"
  on public.work_registry_events for select to authenticated
  using (exists (select 1 from public.admin_users au where au.user_id = (select auth.uid())));
drop policy if exists "Registry admins append events" on public.work_registry_events;
create policy "Registry admins append events"
  on public.work_registry_events for insert to authenticated
  with check (exists (select 1 from public.admin_users au where au.user_id = (select auth.uid())));

drop policy if exists "Registry admins read consents" on public.work_registry_consents;
create policy "Registry admins read consents"
  on public.work_registry_consents for select to authenticated
  using (exists (select 1 from public.admin_users au where au.user_id = (select auth.uid())));
drop policy if exists "Registry admins record consents" on public.work_registry_consents;
create policy "Registry admins record consents"
  on public.work_registry_consents for insert to authenticated
  with check (exists (select 1 from public.admin_users au where au.user_id = (select auth.uid())));

drop policy if exists "Registry admins manage rights reports" on public.rights_reports;
create policy "Registry admins manage rights reports"
  on public.rights_reports for all to authenticated
  using (exists (select 1 from public.admin_users au where au.user_id = (select auth.uid())))
  with check (exists (select 1 from public.admin_users au where au.user_id = (select auth.uid())));

revoke all on public.work_registry, public.work_registry_versions, public.work_registry_events, public.work_registry_consents, public.rights_reports from anon, public;
grant usage on schema public to authenticated;
grant select, insert, update on public.work_registry to authenticated;
grant select, insert on public.work_registry_versions to authenticated;
grant select, insert on public.work_registry_events to authenticated;
grant select, insert on public.work_registry_consents to authenticated;
grant select, insert, update on public.rights_reports to authenticated;

-- Private storage for registry versions and consent/dispute evidence.
insert into storage.buckets (id, name, public, file_size_limit)
values ('ep-registry-files', 'ep-registry-files', false, 104857600)
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit;

drop policy if exists "Registry admins read private registry files" on storage.objects;
create policy "Registry admins read private registry files"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'ep-registry-files'
    and exists (select 1 from public.admin_users au where au.user_id = (select auth.uid()))
  );

drop policy if exists "Registry admins upload private registry files" on storage.objects;
create policy "Registry admins upload private registry files"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'ep-registry-files'
    and exists (select 1 from public.admin_users au where au.user_id = (select auth.uid()))
  );

drop policy if exists "Registry admins update private registry files" on storage.objects;
create policy "Registry admins update private registry files"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'ep-registry-files'
    and exists (select 1 from public.admin_users au where au.user_id = (select auth.uid()))
  )
  with check (
    bucket_id = 'ep-registry-files'
    and exists (select 1 from public.admin_users au where au.user_id = (select auth.uid()))
  );

drop policy if exists "Registry admins delete private registry files" on storage.objects;
create policy "Registry admins delete private registry files"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'ep-registry-files'
    and exists (select 1 from public.admin_users au where au.user_id = (select auth.uid()))
  );

-- Important: work records and rights cases are not hard-deleted through the
-- application. Mark works withdrawn and cases closed/dismissed instead.
-- Versions, events, and consents intentionally have no UPDATE or DELETE grants.
-- Record corrections/revocations as new rows/events instead.
