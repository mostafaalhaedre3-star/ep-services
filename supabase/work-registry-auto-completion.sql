-- EP Services: automatically document completed service requests.
-- Run once AFTER supabase/work-registry.sql in the Supabase SQL Editor.
-- A nullable unique key allows many manually-unlinked records but only one
-- automatic work record for each service request.
do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conrelid = 'public.work_registry'::regclass
      and conname = 'work_registry_service_request_id_key'
  ) then
    alter table public.work_registry
      add constraint work_registry_service_request_id_key unique (service_request_id);
  end if;
end $$;
