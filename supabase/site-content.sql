-- EP Services editable public website content.
create table if not exists public.site_content (
  locale text primary key check (locale in ('ar','en')),
  content jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.site_content enable row level security;
drop policy if exists "Public can read site content" on public.site_content;
create policy "Public can read site content" on public.site_content
for select to anon, authenticated using (true);
drop policy if exists "Admins can manage site content" on public.site_content;
create policy "Admins can manage site content" on public.site_content
for all to authenticated
using (exists (select 1 from public.admin_users au where au.user_id=(select auth.uid())))
with check (exists (select 1 from public.admin_users au where au.user_id=(select auth.uid())));
grant select on public.site_content to anon, authenticated;
grant insert, update, delete on public.site_content to authenticated;

-- Global contact and social settings shared by both languages.
create table if not exists public.site_settings (
  id integer primary key check (id = 1),
  settings jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.site_settings enable row level security;
drop policy if exists "Public can read site settings" on public.site_settings;
create policy "Public can read site settings" on public.site_settings
for select to anon, authenticated using (true);
drop policy if exists "Admins can manage site settings" on public.site_settings;
create policy "Admins can manage site settings" on public.site_settings
for all to authenticated
using (exists (select 1 from public.admin_users au where au.user_id=(select auth.uid())))
with check (exists (select 1 from public.admin_users au where au.user_id=(select auth.uid())));
grant select on public.site_settings to anon, authenticated;
grant insert, update, delete on public.site_settings to authenticated;
