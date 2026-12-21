-- EP Services: owner-controlled member titles and granular permissions.
-- Apply once AFTER the existing owner-member-management.sql and all feature migrations.

create table if not exists public.ep_admin_member_access (
  user_id uuid primary key references public.admin_users(user_id) on delete cascade,
  role_label text not null default 'عضو عادي'
    check (role_label in ('مساعد مالك','مسؤول','مساعد مدير','مساعد','عضو مميز','عضو عادي','عضو إدارة')),
  permissions jsonb not null default jsonb_build_object(
    'requests_view', false,
    'requests_manage', false,
    'completed_view', false,
    'reports_manage', false,
    'portfolio_manage', false,
    'pages_manage', false,
    'content_manage', false
  ),
  updated_at timestamptz not null default now()
);

alter table public.ep_admin_member_access enable row level security;
revoke all on table public.ep_admin_member_access from public, anon, authenticated;

-- Existing administrators keep their current access on the day this migration is applied.
-- New members start with no section permissions until the owner grants them.
insert into public.ep_admin_member_access(user_id, role_label, permissions)
select au.user_id, 'عضو إدارة',
  jsonb_build_object(
    'requests_view', true,
    'requests_manage', true,
    'completed_view', true,
    'reports_manage', true,
    'portfolio_manage', true,
    'pages_manage', true,
    'content_manage', true
  )
from public.admin_users au
where not exists (
  select 1 from public.ep_admin_owner o where o.user_id = au.user_id
)
on conflict (user_id) do nothing;

create or replace function public.ep_admin_has_permission(p_permission text)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog
as $$
  select case
    when (select auth.uid()) is null then false
    when exists (
      select 1 from public.ep_admin_owner o
      where o.singleton is true and o.user_id = (select auth.uid())
    ) then true
    when not exists (
      select 1 from public.admin_users au where au.user_id = (select auth.uid())
    ) then false
    else coalesce((
      select (a.permissions ->> p_permission)::boolean
      from public.ep_admin_member_access a
      where a.user_id = (select auth.uid())
    ), false)
  end;
$$;

create or replace function public.ep_admin_can_read_request(p_request_id uuid)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog
as $$
  select exists (
    select 1
    from public.service_requests r
    where r.id = p_request_id
      and (
        (r.status = 'completed' and public.ep_admin_has_permission('completed_view'))
        or
        (r.status <> 'completed' and public.ep_admin_has_permission('requests_view'))
      )
  );
$$;

create or replace function public.ep_admin_can_read_request_folder(p_folder text)
returns boolean
language plpgsql
stable
security definer
set search_path = pg_catalog
as $$
begin
  if p_folder is null
     or p_folder !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return false;
  end if;
  return public.ep_admin_can_read_request(p_folder::uuid);
end;
$$;

create or replace function public.ep_admin_my_access()
returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog
as $$
declare
  result jsonb;
begin
  if (select auth.uid()) is null
     or not exists (select 1 from public.admin_users au where au.user_id = (select auth.uid())) then
    raise exception 'ADMIN_ONLY' using errcode = '42501';
  end if;

  if exists (
    select 1 from public.ep_admin_owner o
    where o.singleton is true and o.user_id = (select auth.uid())
  ) then
    return jsonb_build_object(
      'role_label', 'المالك الرئيسي',
      'permissions', jsonb_build_object(
        'requests_view', true, 'requests_manage', true, 'completed_view', true,
        'reports_manage', true, 'portfolio_manage', true, 'pages_manage', true,
        'content_manage', true
      )
    );
  end if;

  select jsonb_build_object('role_label', a.role_label, 'permissions', a.permissions)
    into result
  from public.ep_admin_member_access a
  where a.user_id = (select auth.uid());

  return coalesce(result, jsonb_build_object(
    'role_label', 'عضو عادي',
    'permissions', jsonb_build_object(
      'requests_view', false, 'requests_manage', false, 'completed_view', false,
      'reports_manage', false, 'portfolio_manage', false, 'pages_manage', false,
      'content_manage', false
    )
  ));
end;
$$;

-- Replace the list RPC so the owner sees each member's title and permission switches.
drop function if exists public.ep_owner_list_members();
create function public.ep_owner_list_members()
returns table (
  member_user_id uuid,
  email text,
  added_at timestamptz,
  is_owner boolean,
  role_label text,
  permissions jsonb
)
language plpgsql
security definer
set search_path = pg_catalog
as $$
begin
  if not exists (
    select 1 from public.ep_admin_owner o
    where o.singleton is true and o.user_id = (select auth.uid())
  ) then
    raise exception 'OWNER_ONLY' using errcode = '42501';
  end if;

  return query
    select
      au.user_id,
      coalesce(u.email, '')::text,
      au.created_at,
      (o.user_id is not null),
      case when o.user_id is not null then 'المالك الرئيسي' else coalesce(a.role_label, 'عضو عادي') end,
      case when o.user_id is not null then jsonb_build_object(
        'requests_view', true, 'requests_manage', true, 'completed_view', true,
        'reports_manage', true, 'portfolio_manage', true, 'pages_manage', true,
        'content_manage', true
      ) else coalesce(a.permissions, jsonb_build_object(
        'requests_view', false, 'requests_manage', false, 'completed_view', false,
        'reports_manage', false, 'portfolio_manage', false, 'pages_manage', false,
        'content_manage', false
      )) end
    from public.admin_users au
    left join auth.users u on u.id = au.user_id
    left join public.ep_admin_owner o on o.user_id = au.user_id
    left join public.ep_admin_member_access a on a.user_id = au.user_id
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
  if not exists (
    select 1 from public.ep_admin_owner o
    where o.singleton is true and o.user_id = (select auth.uid())
  ) then
    raise exception 'OWNER_ONLY' using errcode = '42501';
  end if;

  normalized_email := lower(btrim(coalesce(p_email, '')));
  if normalized_email = '' or char_length(normalized_email) > 254 then
    raise exception 'INVALID_EMAIL' using errcode = '22023';
  end if;

  select u.id into target_user_id
  from auth.users u
  where lower(u.email) = normalized_email
  limit 1;

  if target_user_id is null then
    raise exception 'AUTH_ACCOUNT_NOT_FOUND' using errcode = 'P0002';
  end if;

  if exists (
    select 1 from public.ep_admin_owner o where o.user_id = target_user_id
  ) then
    raise exception 'OWNER_ALREADY_EXISTS_AS_MEMBER' using errcode = '23505';
  end if;

  insert into public.admin_users(user_id)
  values (target_user_id)
  on conflict (user_id) do nothing;

  insert into public.ep_admin_member_access(user_id, role_label, permissions)
  values (target_user_id, 'عضو عادي', jsonb_build_object(
    'requests_view', false, 'requests_manage', false, 'completed_view', false,
    'reports_manage', false, 'portfolio_manage', false, 'pages_manage', false,
    'content_manage', false
  ))
  on conflict (user_id) do nothing;

  return target_user_id;
end;
$$;

create or replace function public.ep_owner_update_member_access(
  p_user_id uuid,
  p_role_label text,
  p_permissions jsonb
)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog
as $$
declare
  normalized_permissions jsonb;
begin
  if not exists (
    select 1 from public.ep_admin_owner o
    where o.singleton is true and o.user_id = (select auth.uid())
  ) then
    raise exception 'OWNER_ONLY' using errcode = '42501';
  end if;

  if p_user_id is null
     or p_user_id = (select auth.uid())
     or exists (select 1 from public.ep_admin_owner o where o.user_id = p_user_id) then
    raise exception 'OWNER_ACCESS_CANNOT_BE_EDITED' using errcode = '42501';
  end if;

  if not exists (select 1 from public.admin_users au where au.user_id = p_user_id) then
    raise exception 'MEMBER_NOT_FOUND' using errcode = 'P0002';
  end if;

  if p_role_label not in ('مساعد مالك','مسؤول','مساعد مدير','مساعد','عضو مميز','عضو عادي','عضو إدارة') then
    raise exception 'INVALID_ROLE_LABEL' using errcode = '22023';
  end if;

  if p_permissions is null or jsonb_typeof(p_permissions) <> 'object' then
    raise exception 'INVALID_PERMISSIONS' using errcode = '22023';
  end if;
  if exists (
    select 1 from jsonb_each(p_permissions) item
    where item.key not in (
      'requests_view','requests_manage','completed_view','reports_manage',
      'portfolio_manage','pages_manage','content_manage'
    )
    or jsonb_typeof(item.value) <> 'boolean'
  ) then
    raise exception 'INVALID_PERMISSIONS' using errcode = '22023';
  end if;

  normalized_permissions := jsonb_build_object(
    'requests_view',
      coalesce((p_permissions ->> 'requests_view')::boolean, false)
      or coalesce((p_permissions ->> 'requests_manage')::boolean, false),
    'requests_manage', coalesce((p_permissions ->> 'requests_manage')::boolean, false),
    'completed_view', coalesce((p_permissions ->> 'completed_view')::boolean, false),
    'reports_manage', coalesce((p_permissions ->> 'reports_manage')::boolean, false),
    'portfolio_manage', coalesce((p_permissions ->> 'portfolio_manage')::boolean, false),
    'pages_manage', coalesce((p_permissions ->> 'pages_manage')::boolean, false),
    'content_manage', coalesce((p_permissions ->> 'content_manage')::boolean, false)
  );

  update public.ep_admin_member_access
  set role_label = p_role_label,
      permissions = normalized_permissions,
      updated_at = now()
  where user_id = p_user_id;

  if not found then
    insert into public.ep_admin_member_access(user_id, role_label, permissions)
    values (p_user_id, p_role_label, normalized_permissions);
  end if;

  return true;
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
  if not exists (
    select 1 from public.ep_admin_owner o
    where o.singleton is true and o.user_id = (select auth.uid())
  ) then
    raise exception 'OWNER_ONLY' using errcode = '42501';
  end if;
  if p_user_id is null or exists (
    select 1 from public.ep_admin_owner o where o.singleton is true and o.user_id = p_user_id
  ) then
    raise exception 'OWNER_CANNOT_BE_REMOVED' using errcode = '42501';
  end if;
  delete from public.admin_users au where au.user_id = p_user_id;
  get diagnostics deleted_count = row_count;
  return deleted_count > 0;
end;
$$;

-- Use a narrow RPC for automatic work registration. Managers do not need broad
-- SELECT access to private work-registry records to complete a service request.
create or replace function public.ep_register_completed_work(
  p_service_request_id uuid,
  p_title text,
  p_work_type text,
  p_discipline text,
  p_abstract text,
  p_submitter_name text,
  p_submitter_contact text
)
returns table (id uuid, registry_number bigint)
language plpgsql
security definer
set search_path = pg_catalog
as $$
declare
  actor_id uuid := (select auth.uid());
  new_work_id uuid;
  new_registry_number bigint;
begin
  if not public.ep_admin_has_permission('requests_manage') then
    raise exception 'REQUEST_MANAGEMENT_REQUIRED' using errcode = '42501';
  end if;

  if not exists (
    select 1 from public.service_requests r
    where r.id = p_service_request_id and r.status = 'completed'
  ) then
    raise exception 'COMPLETED_REQUEST_NOT_FOUND' using errcode = 'P0002';
  end if;

  insert into public.work_registry(
    service_request_id, title, work_type, discipline, language, abstract, status,
    submitter_name, submitter_contact, created_by, registered_by, registered_at, updated_at
  )
  values (
    p_service_request_id,
    left(coalesce(p_title, 'عمل مكتمل'), 240),
    p_work_type,
    left(coalesce(p_discipline, ''), 160),
    'Other',
    left(coalesce(p_abstract, ''), 5000),
    'registered',
    left(coalesce(p_submitter_name, ''), 200),
    left(coalesce(p_submitter_contact, ''), 200),
    actor_id, actor_id, now(), now()
  )
  on conflict (service_request_id) do nothing
  returning work_registry.id, work_registry.registry_number
  into new_work_id, new_registry_number;

  if new_work_id is not null then
    insert into public.work_registry_events(work_id, event_type, details, actor_id)
    values (
      new_work_id, 'created',
      jsonb_build_object('source', 'service_request_completion'),
      actor_id
    );
  else
    select w.id, w.registry_number
      into new_work_id, new_registry_number
    from public.work_registry w
    where w.service_request_id = p_service_request_id;
  end if;

  if new_work_id is null then
    raise exception 'WORK_REGISTRY_CREATE_FAILED';
  end if;

  return query select new_work_id, new_registry_number;
end;
$$;

revoke all on function public.ep_admin_has_permission(text) from public, anon;
revoke all on function public.ep_admin_can_read_request(uuid) from public, anon;
revoke all on function public.ep_admin_can_read_request_folder(text) from public, anon;
revoke all on function public.ep_admin_my_access() from public, anon;
revoke all on function public.ep_owner_list_members() from public, anon, authenticated;
revoke all on function public.ep_owner_add_member_by_email(text) from public, anon, authenticated;
revoke all on function public.ep_owner_update_member_access(uuid, text, jsonb) from public, anon, authenticated;
revoke all on function public.ep_owner_remove_member(uuid) from public, anon, authenticated;
revoke all on function public.ep_register_completed_work(uuid, text, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.ep_admin_has_permission(text) to authenticated;
grant execute on function public.ep_admin_can_read_request(uuid) to authenticated;
grant execute on function public.ep_admin_can_read_request_folder(text) to authenticated;
grant execute on function public.ep_admin_my_access() to authenticated;
grant execute on function public.ep_owner_list_members() to authenticated;
grant execute on function public.ep_owner_add_member_by_email(text) to authenticated;
grant execute on function public.ep_owner_update_member_access(uuid, text, jsonb) to authenticated;
grant execute on function public.ep_owner_remove_member(uuid) to authenticated;
grant execute on function public.ep_register_completed_work(uuid, text, text, text, text, text, text) to authenticated;

-- Requests: members see only the tabs they were granted. Updating requests is separate.
drop policy if exists "Admins can view service requests" on public.service_requests;
create policy "Permissioned admins can view service requests"
  on public.service_requests for select to authenticated
  using (
    (status <> 'completed' and public.ep_admin_has_permission('requests_view'))
    or
    (status = 'completed' and public.ep_admin_has_permission('completed_view'))
  );

drop policy if exists "Admins can update service requests" on public.service_requests;
create policy "Permissioned admins can update service requests"
  on public.service_requests for update to authenticated
  using (status <> 'completed' and public.ep_admin_has_permission('requests_manage'))
  with check (public.ep_admin_has_permission('requests_manage'));

drop policy if exists "Admins can view file metadata" on public.request_files;
create policy "Permissioned admins can view file metadata"
  on public.request_files for select to authenticated
  using (public.ep_admin_can_read_request(request_id));

drop policy if exists "Admins can read request files" on storage.objects;
create policy "Permissioned admins can read request files"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'ep-request-files'
    and public.ep_admin_can_read_request_folder((storage.foldername(name))[1])
  );

drop policy if exists "Request managers can delete request files" on storage.objects;
create policy "Request managers can delete request files"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'ep-request-files'
    and public.ep_admin_has_permission('requests_manage')
    and public.ep_admin_can_read_request_folder((storage.foldername(name))[1])
  );

-- Ready reports and portfolio are independently controlled.
drop policy if exists "Admins can manage ready reports" on public.ready_reports;
create policy "Permissioned admins can manage ready reports"
  on public.ready_reports for all to authenticated
  using (public.ep_admin_has_permission('reports_manage'))
  with check (public.ep_admin_has_permission('reports_manage'));

drop policy if exists "Admins can manage portfolio works" on public.portfolio_works;
create policy "Permissioned admins can manage portfolio works"
  on public.portfolio_works for all to authenticated
  using (public.ep_admin_has_permission('portfolio_manage'))
  with check (public.ep_admin_has_permission('portfolio_manage'));

drop policy if exists "Admins can upload portfolio images" on storage.objects;
create policy "Permissioned admins can upload portfolio images"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'ep-portfolio-images'
    and (
      public.ep_admin_has_permission('portfolio_manage')
      or public.ep_admin_has_permission('pages_manage')
    )
  );

drop policy if exists "Admins can update portfolio images" on storage.objects;
create policy "Permissioned admins can update portfolio images"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'ep-portfolio-images'
    and (
      public.ep_admin_has_permission('portfolio_manage')
      or public.ep_admin_has_permission('pages_manage')
    )
  )
  with check (
    bucket_id = 'ep-portfolio-images'
    and (
      public.ep_admin_has_permission('portfolio_manage')
      or public.ep_admin_has_permission('pages_manage')
    )
  );

drop policy if exists "Admins can delete portfolio images" on storage.objects;
create policy "Permissioned admins can delete portfolio images"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'ep-portfolio-images'
    and (
      public.ep_admin_has_permission('portfolio_manage')
      or public.ep_admin_has_permission('pages_manage')
    )
  );

-- The Pages tab owns site_settings; the Content tab owns site_content.
drop policy if exists "Admins can manage site settings" on public.site_settings;
create policy "Permissioned admins can manage site settings"
  on public.site_settings for all to authenticated
  using (public.ep_admin_has_permission('pages_manage'))
  with check (public.ep_admin_has_permission('pages_manage'));

drop policy if exists "Admins can manage site content" on public.site_content;
create policy "Permissioned admins can manage site content"
  on public.site_content for all to authenticated
  using (public.ep_admin_has_permission('content_manage'))
  with check (public.ep_admin_has_permission('content_manage'));

-- Completed work records are read-only in this dashboard. Registration happens only
-- through the narrowly scoped RPC above, available to request managers.
drop policy if exists "Registry admins manage works" on public.work_registry;
create policy "Permissioned admins read completed work"
  on public.work_registry for select to authenticated
  using (public.ep_admin_has_permission('completed_view'));

drop policy if exists "Registry admins read versions" on public.work_registry_versions;
create policy "Owner reads registry versions"
  on public.work_registry_versions for select to authenticated
  using (public.ep_is_owner());
drop policy if exists "Registry admins add versions" on public.work_registry_versions;
create policy "Owner adds registry versions"
  on public.work_registry_versions for insert to authenticated
  with check (public.ep_is_owner());

drop policy if exists "Registry admins read events" on public.work_registry_events;
create policy "Owner reads registry events"
  on public.work_registry_events for select to authenticated
  using (public.ep_is_owner());
drop policy if exists "Registry admins append events" on public.work_registry_events;
create policy "Owner appends registry events"
  on public.work_registry_events for insert to authenticated
  with check (public.ep_is_owner());

drop policy if exists "Registry admins read consents" on public.work_registry_consents;
create policy "Owner reads registry consents"
  on public.work_registry_consents for select to authenticated
  using (public.ep_is_owner());
drop policy if exists "Registry admins record consents" on public.work_registry_consents;
create policy "Owner records registry consents"
  on public.work_registry_consents for insert to authenticated
  with check (public.ep_is_owner());

drop policy if exists "Registry admins manage rights reports" on public.rights_reports;
create policy "Owner manages rights reports"
  on public.rights_reports for all to authenticated
  using (public.ep_is_owner())
  with check (public.ep_is_owner());

-- Grant only the fields this dashboard actually displays from the private registry.
revoke select, insert, update, delete on public.work_registry from authenticated;
grant select (id, registry_number, title, service_request_id, created_at) on public.work_registry to authenticated;

-- These internal registry records are not exposed through ordinary member sessions.
revoke all on public.work_registry_versions, public.work_registry_events,
  public.work_registry_consents, public.rights_reports from authenticated;
grant select, insert on public.work_registry_events to authenticated;
grant select, insert on public.work_registry_versions to authenticated;
grant select, insert on public.work_registry_consents to authenticated;
grant select, insert, update on public.rights_reports to authenticated;

-- Keep registry evidence private to the owner.
drop policy if exists "Registry admins read private registry files" on storage.objects;
drop policy if exists "Registry admins upload private registry files" on storage.objects;
drop policy if exists "Registry admins update private registry files" on storage.objects;
drop policy if exists "Registry admins delete private registry files" on storage.objects;
create policy "Owner accesses private registry files"
  on storage.objects for all to authenticated
  using (bucket_id = 'ep-registry-files' and public.ep_is_owner())
  with check (bucket_id = 'ep-registry-files' and public.ep_is_owner());

-- Ensure the profile and permission RPCs cannot be used to elevate non-owner accounts.
-- The owner continues to bypass all section checks but cannot be edited or removed by RPC.
