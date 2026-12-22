-- EP Services: owner-controlled deletion of completed customer requests.
-- Apply once AFTER member-permissions.sql and request-delete-permission.sql.
-- The completed work-registry record is preserved; only the customer request and
-- its private uploaded attachments are removed.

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

  if p_role_label not in ('مساعد مالك','مسؤول','مساعد مدير','مساعد','عضو مميز','عضو عادي') then
    raise exception 'INVALID_ROLE_LABEL' using errcode = '22023';
  end if;

  if p_permissions is null or jsonb_typeof(p_permissions) <> 'object' then
    raise exception 'INVALID_PERMISSIONS' using errcode = '22023';
  end if;
  if exists (
    select 1 from jsonb_each(p_permissions) item
    where item.key not in (
      'requests_view','requests_manage','completed_view','completed_delete',
      'reports_manage','portfolio_manage','pages_manage','content_manage'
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
    'completed_view',
      coalesce((p_permissions ->> 'completed_view')::boolean, false)
      or coalesce((p_permissions ->> 'completed_delete')::boolean, false),
    'completed_delete', coalesce((p_permissions ->> 'completed_delete')::boolean, false),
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

revoke all on function public.ep_owner_update_member_access(uuid, text, jsonb) from public, anon, authenticated;
grant execute on function public.ep_owner_update_member_access(uuid, text, jsonb) to authenticated;

-- The separate permission switch is false for existing members until the owner enables it.
-- Deleting a completed request also requires visibility of the completed tab.
grant delete on table public.service_requests to authenticated;

drop policy if exists "Permissioned admins can delete completed requests" on public.service_requests;
create policy "Permissioned admins can delete completed requests"
  on public.service_requests for delete to authenticated
  using (
    status = 'completed'
    and public.ep_admin_has_permission('completed_delete')
  );

-- Uploaded files must be removed before the request row, while its folder still exists.
drop policy if exists "Permissioned admins can delete completed request files" on storage.objects;
create policy "Permissioned admins can delete completed request files"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'ep-request-files'
    and public.ep_admin_has_permission('completed_delete')
    and public.ep_admin_can_read_request_folder((storage.foldername(name))[1])
  );
