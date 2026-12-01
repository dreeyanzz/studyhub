-- STORY-17 (#485): the Seeker's latest reservations, for the portal's notification bell.
-- Never edit this file once applied; add a new migration instead.
--
-- The bell (lib/data/notifications.ts) read public.reservations directly, but Seekers
-- have no grant on that table: they read their reservations only through functions
-- (STORY-09 design §2). So the read failed and the Seeker's bell was always empty.
-- This function returns the few columns the bell shows, for the caller's own rows only,
-- and records lapses first (D-047), so a hold whose window passed reads as ended.

create function public.my_recent_reservations(p_limit integer default 5)
returns table (
  reservation_id uuid,
  reservation_status public.reservation_status,
  payment_status public.payment_status,
  space_name text,
  unit_label text,
  updated_at timestamptz
)
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_caller_id uuid;
  v_limit integer;
  v_unit_ids uuid[];
begin
  v_caller_id := (select auth.uid());
  if v_caller_id is null then
    raise exception 'permission denied'
      using errcode = '42501';
  end if;

  v_limit := greatest(1, least(coalesce(p_limit, 5), 20));

  -- 1. Record lapses first for the units of the caller's active holds (D-047).
  select coalesce(array_agg(distinct r.unit_id), '{}')
  into v_unit_ids
  from public.reservations r
  where r.seeker_id = v_caller_id
    and r.status in ('pending_payment', 'reserved', 'occupied')
    and r.unit_id is not null;

  if coalesce(array_length(v_unit_ids, 1), 0) > 0 then
    perform private.record_lapses(v_unit_ids);
  end if;

  -- 2. The caller's latest reservations, paid or not, newest change first.
  return query
  select
    r.id,
    r.status,
    p.status,
    s.name,
    r.unit_label,
    r.updated_at
  from public.reservations r
  join public.payments p on p.reservation_id = r.id
  join public.spaces s on s.id = r.space_id
  where r.seeker_id = v_caller_id
  order by r.updated_at desc, r.id desc
  limit v_limit;
end;
$$;

comment on function public.my_recent_reservations(integer) is
  'Returns the caller''s latest reservations for the notification bell, recording lapses first. STORY-17 (#485, D-047).';

revoke all on function public.my_recent_reservations(integer)
  from public, anon, authenticated;
grant execute on function public.my_recent_reservations(integer)
  to authenticated;
