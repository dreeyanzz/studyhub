-- Host UX & Operational Safety migration (STORY-17: H2 & H5)
-- 1. [H2] Widen public.units grid_col from 0..5 (6 cols) to 0..11 (12 cols) and
--    col_bounds to grid_col + col_span <= 12 so Hosts can extend seat maps horizontally.
-- 2. [H5] Enforce s.status = 'verified' inside public.check_in_walk_in so non-Verified
--    Spaces cannot run walk-in check-ins at the database security boundary.

alter table public.units
  drop constraint if exists units_grid_col_check,
  drop constraint if exists col_bounds;

alter table public.units
  add constraint units_grid_col_check
    check (grid_col >= 0 and grid_col <= 11),
  add constraint col_bounds
    check (grid_col + col_span <= 12);

create or replace function public.check_in_walk_in(
  p_unit_id uuid,
  p_customer_name text,
  p_package_id uuid default null,
  p_notes text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_caller_id uuid;
  v_unit record;
  v_space record;
  v_pkg_id uuid;
  v_pkg_name text;
  v_pkg_duration_minutes integer;
  v_pkg_price_php integer;
  v_now timestamptz;
  v_clean_name text;
  v_clean_notes text;
  v_session_id uuid;
begin
  v_caller_id := (select auth.uid());
  if v_caller_id is null then
    raise exception 'permission denied' using errcode = '42501';
  end if;

  if not exists (
    select 1 from public.profiles p where p.id = v_caller_id and p.role = 'host'
  ) then
    raise exception 'permission denied' using errcode = '42501';
  end if;

  v_clean_name := btrim(coalesce(p_customer_name, ''));
  if char_length(v_clean_name) < 1 or char_length(v_clean_name) > 80 then
    raise exception 'invalid_customer_name'
      using errcode = 'P0001', hint = 'invalid_customer_name';
  end if;

  v_clean_notes := nullif(btrim(coalesce(p_notes, '')), '');
  if v_clean_notes is not null and char_length(v_clean_notes) > 160 then
    raise exception 'invalid_notes'
      using errcode = 'P0001', hint = 'invalid_notes';
  end if;

  select u.id, u.space_id, u.label, u.host_state
  into v_unit
  from public.units u
  where u.id = p_unit_id
  for update;

  if v_unit.id is null then
    raise exception 'unit_not_found'
      using errcode = 'P0001', hint = 'unit_not_found';
  end if;

  select s.id, s.host_id, s.status, s.overtime_rate_php, s.allows_open_time, s.open_time_rate_php
  into v_space
  from public.spaces s
  where s.id = v_unit.space_id;

  if v_space.id is null or v_space.host_id != v_caller_id then
    raise exception 'permission denied' using errcode = '42501';
  end if;

  -- [H5] Live walk-in operations are locked until the Space is Verified.
  if v_space.status <> 'verified' then
    raise exception 'space_not_verified'
      using errcode = 'P0001', hint = 'space_not_verified';
  end if;

  -- Record any lapsed Seeker holds on this unit before checking availability
  perform private.record_lapses(array[p_unit_id]);

  if v_unit.host_state != 'available'
     or exists (
       select 1 from public.reservations r
       where r.unit_id = p_unit_id
         and r.status in ('pending_payment', 'reserved', 'occupied')
     )
     or exists (
       select 1 from public.walk_in_sessions w
       where w.unit_id = p_unit_id
         and w.status = 'active'
     ) then
    raise exception 'unit_not_available'
      using errcode = 'P0001', hint = 'unit_not_available';
  end if;

  if p_package_id is not null then
    select sp.id, sp.name, sp.duration_minutes, sp.price_php
    into v_pkg_id, v_pkg_name, v_pkg_duration_minutes, v_pkg_price_php
    from public.space_packages sp
    where sp.id = p_package_id
      and sp.space_id = v_space.id;

    if not found then
      raise exception 'invalid_package'
        using errcode = 'P0001', hint = 'invalid_package';
    end if;
  elsif not coalesce(v_space.allows_open_time, false)
        and exists (select 1 from public.space_packages sp where sp.space_id = v_space.id) then
    raise exception 'invalid_package'
      using errcode = 'P0001', hint = 'invalid_package';
  end if;

  v_now := clock_timestamp();

  insert into public.walk_in_sessions (
    space_id,
    unit_id,
    unit_label,
    customer_name,
    notes,
    package_id,
    package_name,
    package_duration_minutes,
    package_price_php,
    overtime_rate_php,
    status,
    checked_in_at
  ) values (
    v_space.id,
    v_unit.id,
    v_unit.label,
    v_clean_name,
    v_clean_notes,
    v_pkg_id,
    v_pkg_name,
    v_pkg_duration_minutes,
    coalesce(v_pkg_price_php, 0),
    case
      when p_package_id is not null then coalesce(v_space.overtime_rate_php, 50)
      when coalesce(v_space.allows_open_time, false) then coalesce(v_space.open_time_rate_php, v_space.overtime_rate_php, 50)
      else 0
    end,
    'active',
    v_now
  )
  returning id into v_session_id;

  update public.units
  set host_state = 'occupied',
      host_updated_at = v_now
  where id = v_unit.id;

  return jsonb_build_object(
    'session_id', v_session_id,
    'unit_id', v_unit.id,
    'unit_label', v_unit.label,
    'customer_name', v_clean_name,
    'checked_in_at', v_now,
    'package_name', v_pkg_name,
    'package_duration_minutes', v_pkg_duration_minutes,
    'package_price_php', coalesce(v_pkg_price_php, 0),
    'overtime_rate_php', case
      when p_package_id is not null then coalesce(v_space.overtime_rate_php, 50)
      when coalesce(v_space.allows_open_time, false) then coalesce(v_space.open_time_rate_php, v_space.overtime_rate_php, 50)
      else 0
    end
  );
end;
$$;

revoke all on function public.check_in_walk_in(uuid, text, uuid, text) from public, anon, authenticated;
grant execute on function public.check_in_walk_in(uuid, text, uuid, text) to authenticated;
