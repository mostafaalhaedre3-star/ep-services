-- EP Services: allow permissioned request managers to delete report requests.
-- Apply once AFTER member-permissions.sql.
-- This matches the admin dashboard's existing "reject report and delete" workflow.

grant delete on table public.service_requests to authenticated;

drop policy if exists "Request managers can delete rejected report requests" on public.service_requests;
create policy "Request managers can delete rejected report requests"
  on public.service_requests for delete to authenticated
  using (
    service_type = 'reports'
    and public.ep_admin_has_permission('requests_manage')
  );
