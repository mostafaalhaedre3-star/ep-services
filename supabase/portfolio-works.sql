-- EP Services: database-managed portfolio / أعمالنا
-- Run once in Supabase SQL Editor. Public visitors can read published works only.
create table if not exists public.portfolio_works (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 2 and 180),
  category integer not null default 0 check (category between 0 and 4),
  description text not null default '' check (char_length(description) <= 3000),
  image_url text check (image_url is null or (char_length(image_url) <= 1000 and image_url ~* '^https://')),
  sort_order integer not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists portfolio_works_public_order_idx
  on public.portfolio_works (is_published, sort_order, created_at desc);
alter table public.portfolio_works enable row level security;
drop policy if exists "Public can view published portfolio works" on public.portfolio_works;
create policy "Public can view published portfolio works"
  on public.portfolio_works for select to anon, authenticated
  using (is_published = true);
drop policy if exists "Admins can manage portfolio works" on public.portfolio_works;
create policy "Admins can manage portfolio works"
  on public.portfolio_works for all to authenticated
  using (exists (select 1 from public.admin_users au where au.user_id = (select auth.uid())))
  with check (exists (select 1 from public.admin_users au where au.user_id = (select auth.uid())));
grant usage on schema public to anon, authenticated;
grant select on public.portfolio_works to anon, authenticated;
grant insert, update, delete on public.portfolio_works to authenticated;
