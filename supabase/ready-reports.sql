-- EP Services: ready-report catalogue and personalized student orders
-- Run this migration once in Supabase SQL Editor after the existing schema.sql.
-- Public visitors can only read published catalogue entries. Full report files
-- and all student orders remain private to authorized administrators.

create table if not exists public.ready_reports (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (char_length(slug) between 2 and 100),
  title text not null check (char_length(title) between 3 and 180),
  university text not null default '' check (char_length(university) <= 160),
  college text not null default '' check (char_length(college) <= 160),
  department text not null default '' check (char_length(department) <= 160),
  course text not null default '' check (char_length(course) <= 160),
  lecturer text not null default '' check (char_length(lecturer) <= 160),
  stage text not null default '' check (char_length(stage) <= 80),
  description text not null default '' check (char_length(description) <= 3000),
  outline text not null default '' check (char_length(outline) <= 5000),
  pages integer check (pages is null or pages between 1 and 500),
  language text not null default 'Arabic' check (language in ('Arabic','English','Both')),
  base_price numeric(12,2) not null default 0 check (base_price >= 0),
  currency text not null default 'IQD' check (currency in ('IQD','USD')),
  estimated_days integer check (estimated_days is null or estimated_days between 1 and 90),
  preview_image_url text check (preview_image_url is null or char_length(preview_image_url) <= 1000),
  is_published boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.service_requests
  add column if not exists ready_report_id uuid references public.ready_reports(id) on delete set null,
  add column if not exists student_section text check (student_section is null or char_length(student_section) <= 80),
  add column if not exists university_id text check (university_id is null or char_length(university_id) <= 80),
  add column if not exists study_type text check (study_type is null or study_type in ('morning','evening','other')),
  add column if not exists custom_requirements text check (custom_requirements is null or char_length(custom_requirements) <= 3000);

create index if not exists ready_reports_public_order_idx
  on public.ready_reports (is_published, sort_order, created_at desc);
create index if not exists service_requests_ready_report_idx
  on public.service_requests (ready_report_id);

alter table public.ready_reports enable row level security;

drop policy if exists "Public can view published ready reports" on public.ready_reports;
create policy "Public can view published ready reports"
  on public.ready_reports for select to anon, authenticated
  using (is_published = true);

drop policy if exists "Admins can manage ready reports" on public.ready_reports;
create policy "Admins can manage ready reports"
  on public.ready_reports for all to authenticated
  using (exists (select 1 from public.admin_users au where au.user_id = (select auth.uid())))
  with check (exists (select 1 from public.admin_users au where au.user_id = (select auth.uid())));

drop policy if exists "Visitors can submit service requests" on public.service_requests;
create policy "Visitors can submit service requests"
  on public.service_requests for insert to anon, authenticated
  with check (
    status = 'new'
    and admin_notes is null
    and whatsapp_opened_at is null
    and (
      ready_report_id is null
      or exists (
        select 1 from public.ready_reports rr
        where rr.id = ready_report_id and rr.is_published = true
      )
    )
  );

grant usage on schema public to anon, authenticated;
grant select on public.ready_reports to anon, authenticated;
grant insert, update, delete on public.ready_reports to authenticated;
grant select, insert, update on public.service_requests to authenticated;
grant insert on public.service_requests to anon, authenticated;

-- No public read access is granted to service_requests or report source files.
