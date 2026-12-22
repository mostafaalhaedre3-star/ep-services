-- EP Services: secure real-time updates for homepage design voting.
-- Apply once in Supabase SQL Editor after homepage-community-preview.sql.
-- Public clients receive only a harmless "vote changed" signal; individual voter IDs
-- and vote choices remain private. Detailed live totals are owner-only.

create or replace function public.ep_get_homepage_design_vote_results(p_round_id bigint default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_catalog
as $$
declare
  selected_round_id bigint;
  total_count bigint;
  options_json jsonb;
begin
  if auth.uid() is null or not public.ep_is_owner() then
    raise exception 'NOT_AUTHORIZED' using errcode = '42501';
  end if;

  select r.id into selected_round_id
  from public.homepage_design_poll_rounds r
  where p_round_id is null or r.id = p_round_id
  order by r.id desc
  limit 1;

  if selected_round_id is null then
    return jsonb_build_object('round_id', null, 'total_votes', 0, 'options', '[]'::jsonb);
  end if;

  select count(*) into total_count
  from public.homepage_design_votes v
  where v.round_id = selected_round_id;

  select coalesce(jsonb_agg(
    jsonb_build_object(
      'option_key', o.option_key,
      'title_ar', o.title_ar,
      'title_en', o.title_en,
      'is_active', o.is_active,
      'sort_order', o.sort_order,
      'vote_count', (
        select count(*)
        from public.homepage_design_votes v
        where v.round_id = o.round_id and v.option_key = o.option_key
      )
    ) order by o.sort_order, o.created_at
  ), '[]'::jsonb)
  into options_json
  from public.homepage_design_options o
  where o.round_id = selected_round_id;

  return jsonb_build_object(
    'round_id', selected_round_id,
    'total_votes', total_count,
    'options', options_json
  );
end;
$$;

revoke all on function public.ep_get_homepage_design_vote_results(bigint) from public, anon, authenticated;
grant execute on function public.ep_get_homepage_design_vote_results(bigint) to authenticated;

create or replace function public.ep_broadcast_homepage_vote_change()
returns trigger
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  changed_round_id bigint;
begin
  if tg_op = 'DELETE' then
    changed_round_id := old.round_id;
  else
    changed_round_id := new.round_id;
  end if;

  perform realtime.send(
    jsonb_build_object(
      'round_id', changed_round_id,
      'changed_at', clock_timestamp()
    ),
    'vote_changed',
    'homepage-design-poll:' || changed_round_id::text,
    false
  );

  return null;
end;
$$;

revoke all on function public.ep_broadcast_homepage_vote_change() from public, anon, authenticated;

drop trigger if exists ep_homepage_vote_realtime on public.homepage_design_votes;
create trigger ep_homepage_vote_realtime
after insert or update or delete on public.homepage_design_votes
for each row execute function public.ep_broadcast_homepage_vote_change();

create or replace function public.ep_broadcast_homepage_poll_state()
returns trigger
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
begin
  if old.is_open is distinct from new.is_open
     or old.ends_at is distinct from new.ends_at
     or old.starts_at is distinct from new.starts_at then
    perform realtime.send(
      jsonb_build_object(
        'round_id', new.id,
        'is_open', new.is_open,
        'starts_at', new.starts_at,
        'ends_at', new.ends_at,
        'changed_at', clock_timestamp()
      ),
      'poll_state_changed',
      'homepage-design-poll:' || new.id::text,
      false
    );
  end if;

  return null;
end;
$$;

revoke all on function public.ep_broadcast_homepage_poll_state() from public, anon, authenticated;

drop trigger if exists ep_homepage_poll_state_realtime on public.homepage_design_poll_rounds;
create trigger ep_homepage_poll_state_realtime
after update on public.homepage_design_poll_rounds
for each row execute function public.ep_broadcast_homepage_poll_state();
