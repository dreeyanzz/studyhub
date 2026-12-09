-- Custom Host Rate Packages, Overtime Rate & Stay Tracking (STORY-17)
-- Adds `public.space_packages`, `spaces.overtime_rate_php`, reservation package/overtime
-- snapshot columns, optional `p_package_id` on `hold_unit`, overtime computation on `check_out`,
-- extended `my_reservation`, and `host_occupied_sessions(p_space_id)`.

-- 1. Host-configurable per-hour overtime rate + opt-in open-time settings on spaces
alter table public.spaces
  add column if not exists overtime_rate_php integer not null default 50
  check (overtime_rate_php >= 0 and overtime_rate_php <= 10000);

alter table public.spaces
  add column if not exists allows_open_time boolean not null default false;

alter table public.spaces
  add column if not exists open_time_rate_php integer null
  check (open_time_rate_php is null or (open_time_rate_php >= 0 and open_time_rate_php <= 10000));

-- `spaces` grants insert and update column by column, so a Host can set
-- these three only when they are listed. Never `status`, which only set_space_status changes (D-053).
grant insert (overtime_rate_php, allows_open_time, open_time_rate_php),
  update (overtime_rate_php, allows_open_time, open_time_rate_php)
  on table public.spaces to authenticated;

-- 2. Custom rate packages table
create table public.space_packages (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces(id) on delete cascade,
  category text not null check (char_length(trim(category)) between 1 and 40),
  name text not null check (char_length(trim(name)) between 1 and 60),
  duration_minutes integer not null check (duration_minutes >= 15 and duration_minutes <= 1440),
  price_php integer not null check (price_php >= 0 and price_php <= 100000),
  subtitle text check (subtitle is null or char_length(trim(subtitle)) <= 100),
  position integer not null default 0 check (position >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index space_packages_space_order_idx
  on public.space_packages (space_id, position, created_at);

create trigger space_packages_set_updated_at
  before update on public.space_packages
  for each row execute function private.set_updated_at();

alter table public.space_packages enable row level security;

-- Public/Seekers see packages of Verified Spaces; owning Host sees their own; Admin sees all.
create policy space_packages_select
  on public.space_packages
  for select
  to anon, authenticated
  using (
    exists (
      select 1
      from public.spaces s
      where s.id = space_packages.space_id
        and (
          s.status = 'verified'
          or s.host_id = (select auth.uid())
          or (select private.has_role('admin'))
        )
    )
  );

create policy space_packages_insert_host
  on public.space_packages
  for insert
  to authenticated
  with check (
    (select private.has_role('host'))
    and exists (
      select 1
      from public.spaces s
      where s.id = space_packages.space_id
        and s.host_id = (select auth.uid())
    )
  );

create policy space_packages_update_host
  on public.space_packages
  for update
  to authenticated
  using (
    (select private.has_role('host'))
    and exists (
      select 1
      from public.spaces s
      where s.id = space_packages.space_id
        and s.host_id = (select auth.uid())
    )
  )
  with check (
    (select private.has_role('host'))
    and exists (
      select 1
      from public.spaces s
      where s.id = space_packages.space_id
        and s.host_id = (select auth.uid())
    )
  );

create policy space_packages_delete_host
  on public.space_packages
  for delete
  to authenticated
  using (
    (select private.has_role('host'))
    and exists (
      select 1
      from public.spaces s
      where s.id = space_packages.space_id
        and s.host_id = (select auth.uid())
    )
  );

grant select on public.space_packages to anon, authenticated;
grant insert, update, delete on public.space_packages to authenticated;

-- 3. Snapshot columns on reservations (nullable/defaulted for backwards compatibility)
alter table public.reservations
  add column if not exists package_id uuid references public.space_packages(id) on delete set null,
  add column if not exists package_name text,
  add column if not exists package_duration_minutes integer check (package_duration_minutes is null or package_duration_minutes > 0),
  add column if not exists package_price_php integer check (package_price_php is null or package_price_php >= 0),
  add column if not exists overtime_rate_php integer check (overtime_rate_php is null or overtime_rate_php >= 0),
  add column if not exists overtime_minutes integer not null default 0 check (overtime_minutes >= 0),
  add column if not exists overtime_fee_php integer not null default 0 check (overtime_fee_php >= 0);

-- 4. Update public.hold_unit with optional p_package_id (default null for Open-time)
drop function public.hold_unit(uuid, integer);

create or replace function public.hold_unit(
  p_unit_id uuid,
  p_wait_window_minutes integer,
  p_package_id uuid default null
)
returns table (
  reservation_id uuid,
  status public.reservation_status,
  checkout_url text,
  created boolean
)
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_caller_held_units uuid[];
  v_units_to_lapse uuid[];
  v_unit record;
  v_space record;
  -- Scalars, not a record: PL/pgSQL reads a record field even in a case branch
  -- that is not taken, and an unassigned record raises 55000 when no package is chosen.
  v_pkg_id uuid;
  v_pkg_name text;
  v_pkg_duration_minutes integer;
  v_pkg_price_php integer;
  v_existing_res_id uuid;
  v_existing_status public.reservation_status;
  v_existing_checkout_url text;
  v_payment_window interval;
  v_fee_amount integer;
  v_wait_interval interval;
  v_now timestamptz;
  v_next_closing timestamptz;
  v_payment_window_ends_at timestamptz;
  v_new_reservation_id uuid;
  v_new_status public.reservation_status;
  v_constraint_name text;
begin
  -- 1. Refuses with 42501 unless caller is a Seeker (N5)
  if not (select private.has_role('seeker')) then
    raise exception 'Only Seeker accounts can hold units.'
      using errcode = '42501';
  end if;

  -- 2. Records lapses for the unit, and for the caller's own hold (D-008, D-047)
  select coalesce(array_agg(distinct r.unit_id), '{}')
  into v_caller_held_units
  from public.reservations r
  where r.seeker_id = (select auth.uid())
    and r.status in ('pending_payment', 'reserved', 'occupied');

  v_units_to_lapse := array(
    select distinct u
    from unnest(array_append(v_caller_held_units, p_unit_id)) as u
    where u is not null
  );

  if array_length(v_units_to_lapse, 1) > 0 then
    perform private.record_lapses(v_units_to_lapse);
  end if;

  -- 3. Locks the unit. If caller already holds this unit, returns that hold unchanged (W2)
  select u.id, u.space_id, u.label, u.host_state
  into v_unit
  from public.units u
  where u.id = p_unit_id
  for update;

  if v_unit.id is not null then
    select r.id, r.status, p.checkout_url
    into v_existing_res_id, v_existing_status, v_existing_checkout_url
    from public.reservations r
    left join public.payments p on p.reservation_id = r.id
    where r.unit_id = p_unit_id
      and r.seeker_id = (select auth.uid())
      and r.status in ('pending_payment', 'reserved', 'occupied');

    if found then
      return query select v_existing_res_id, v_existing_status, v_existing_checkout_url, false;
      return;
    end if;
  end if;

  -- 4. Refuses with P0001 and one of these hints, in this exact order:
  --   a) unit_not_found: no such unit, or its Space isn't Verified (N4, D-055)
  if v_unit.id is null then
    raise exception 'unit_not_found'
      using errcode = 'P0001', hint = 'unit_not_found';
  end if;

  select s.id, s.status, s.opens_at, s.closes_at, s.max_wait_window, s.overtime_rate_php, s.allows_open_time, s.open_time_rate_php
  into v_space
  from public.spaces s
  where s.id = v_unit.space_id;

  if v_space.id is null or v_space.status != 'verified' then
    raise exception 'unit_not_found'
      using errcode = 'P0001', hint = 'unit_not_found';
  end if;

  --   b) space_closed: the Space is closed now (N4)
  v_now := clock_timestamp();
  if not private.is_open(v_space.opens_at, v_space.closes_at, v_now) then
    raise exception 'space_closed'
      using errcode = 'P0001', hint = 'space_closed';
  end if;

  --   c) wait_window_not_allowed: not a valid wait window, or longer than the Space's maximum (N4)
  if p_wait_window_minutes is null
     or p_wait_window_minutes not in (15, 30, 45, 60, 75, 90, 105, 120)
     or (p_wait_window_minutes * interval '1 minute') > v_space.max_wait_window then
    raise exception 'wait_window_not_allowed'
      using errcode = 'P0001', hint = 'wait_window_not_allowed';
  end if;

  --   d) wait_window_past_closing: payment window and wait window don't both fit before closing time (N4, D-048)
  select s.payment_window, s.fee_amount
  into v_payment_window, v_fee_amount
  from private.reservation_settings s
  limit 1;

  v_wait_interval := p_wait_window_minutes * interval '1 minute';
  v_next_closing := private.next_closing_time(v_space.opens_at, v_space.closes_at, v_now);

  if v_next_closing is not null then
    if v_now + v_payment_window + v_wait_interval > v_next_closing then
      raise exception 'wait_window_past_closing'
        using errcode = 'P0001', hint = 'wait_window_past_closing';
    end if;
  end if;

  --   e) unit_not_available: the unit has a hold, or its Host-set state isn't available (N1)
  if v_unit.host_state != 'available' or exists (
    select 1 from public.reservations r
    where r.unit_id = p_unit_id
      and r.status in ('pending_payment', 'reserved', 'occupied')
  ) then
    raise exception 'unit_not_available'
      using errcode = 'P0001', hint = 'unit_not_available';
  end if;

  --   f) seeker_has_hold: the caller holds another unit (N2)
  if exists (
    select 1 from public.reservations r
    where r.seeker_id = (select auth.uid())
      and r.status in ('pending_payment', 'reserved', 'occupied')
  ) then
    raise exception 'seeker_has_hold'
      using errcode = 'P0001', hint = 'seeker_has_hold';
  end if;

  --   g) invalid_package: the package isn't this Space's, or the Space has packages,
  --      no Open-time, and none was chosen
  -- Validate optional package belongs to this Space.
  -- If the Space has published rate packages and did NOT opt into Open-time seating,
  -- a Seeker MUST pick one of those packages (cannot bypass into open-time).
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

    -- Connect selected package price directly to Stripe Sandbox checkout (in centavos).
    -- Free (₱0) packages or open-time holds fall back to the default reservation fee.
    if v_pkg_price_php > 0 then
      v_fee_amount := v_pkg_price_php * 100;
    end if;
  elsif not coalesce(v_space.allows_open_time, false)
        and exists (select 1 from public.space_packages sp where sp.space_id = v_space.id) then
    raise exception 'invalid_package'
      using errcode = 'P0001', hint = 'invalid_package';
  end if;

  -- 5. Inserts reservation and pending payment
  v_payment_window_ends_at := v_now + v_payment_window;

  begin
    insert into public.reservations (
      seeker_id,
      space_id,
      unit_id,
      unit_label,
      status,
      wait_window,
      payment_window_ends_at,
      package_id,
      package_name,
      package_duration_minutes,
      package_price_php,
      overtime_rate_php
    ) values (
      (select auth.uid()),
      v_space.id,
      v_unit.id,
      v_unit.label,
      'pending_payment',
      v_wait_interval,
      v_payment_window_ends_at,
      v_pkg_id,
      v_pkg_name,
      v_pkg_duration_minutes,
      v_pkg_price_php,
      case
        when p_package_id is not null then v_space.overtime_rate_php
        when coalesce(v_space.allows_open_time, false) then coalesce(v_space.open_time_rate_php, v_space.overtime_rate_php, 50)
        else null
      end
    )
    returning reservations.id, reservations.status into v_new_reservation_id, v_new_status;

    insert into public.payments (
      reservation_id,
      status,
      fee_amount
    ) values (
      v_new_reservation_id,
      'pending',
      v_fee_amount
    );
  exception
    when unique_violation then
      get stacked diagnostics v_constraint_name = constraint_name;
      if v_constraint_name = 'reservations_one_active_hold_per_unit' then
        raise exception 'unit_not_available'
          using errcode = 'P0001', hint = 'unit_not_available';
      elsif v_constraint_name = 'reservations_one_active_hold_per_seeker' then
        raise exception 'seeker_has_hold'
          using errcode = 'P0001', hint = 'seeker_has_hold';
      else
        if exists (
          select 1 from public.reservations
          where unit_id = v_unit.id and status in ('pending_payment', 'reserved', 'occupied')
        ) then
          raise exception 'unit_not_available'
            using errcode = 'P0001', hint = 'unit_not_available';
        else
          raise exception 'seeker_has_hold'
            using errcode = 'P0001', hint = 'seeker_has_hold';
        end if;
      end if;
  end;

  -- 6. Returns reservation_id, status, checkout_url and created
  return query select v_new_reservation_id, v_new_status, null::text, true;
  return;
end;
$$;

comment on function public.hold_unit(uuid, integer, uuid) is
  'Holds an available unit for a Seeker, optionally snapshotting a Space rate package, and creates pending payment. STORY-09, STORY-17.';

revoke all on function public.hold_unit(uuid, integer, uuid) from public, anon, authenticated;
grant execute on function public.hold_unit(uuid, integer, uuid) to authenticated;

-- 5. Update public.check_out to compute and record overtime minutes & fee (5-min grace, per started hour)
create or replace function public.check_out(p_reservation_id uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_caller_id uuid;
  v_probe_id uuid;
  v_probe_unit_id uuid;
  v_probe_seeker_id uuid;
  v_res public.reservations%rowtype;
  v_now timestamptz;
  v_elapsed_minutes integer := 0;
  v_overtime_minutes integer := 0;
  v_overtime_fee integer := 0;
begin
  v_caller_id := (select auth.uid());
  if v_caller_id is null or p_reservation_id is null then
    raise exception 'permission denied'
      using errcode = '42501';
  end if;

  select r.id, r.unit_id, r.seeker_id
  into v_probe_id, v_probe_unit_id, v_probe_seeker_id
  from public.reservations r
  where r.id = p_reservation_id;

  if not found or v_probe_seeker_id is distinct from v_caller_id then
    raise exception 'permission denied'
      using errcode = '42501';
  end if;

  if v_probe_unit_id is not null then
    perform 1
    from public.units u
    where u.id = v_probe_unit_id
    for update;
  end if;

  select r.*
  into v_res
  from public.reservations r
  where r.id = p_reservation_id
  for update;

  if not found or v_res.seeker_id is distinct from v_caller_id then
    raise exception 'permission denied'
      using errcode = '42501';
  end if;

  if v_res.unit_id is not null then
    perform private.record_lapses(array[v_res.unit_id]);

    select r.*
    into v_res
    from public.reservations r
    where r.id = p_reservation_id;
  end if;

  if v_res.status in ('expired', 'no_show', 'completed', 'cancelled') then
    raise exception 'hold has already ended'
      using errcode = 'P0001', hint = 'hold_ended';
  end if;

  if v_res.status in ('pending_payment', 'reserved') then
    raise exception 'reservation is not checked in'
      using errcode = 'P0001', hint = 'not_checked_in';
  end if;

  v_now := clock_timestamp();

  if v_res.checked_in_at is not null then
    v_elapsed_minutes := greatest(
      0,
      floor(extract(epoch from (v_now - v_res.checked_in_at)) / 60)::integer
    );
  end if;

  if v_res.package_duration_minutes is not null and v_res.checked_in_at is not null then
    v_overtime_minutes := greatest(0, v_elapsed_minutes - v_res.package_duration_minutes);
    if v_overtime_minutes > 5 then
      v_overtime_fee := ceil(v_overtime_minutes / 60.0)::integer * coalesce(v_res.overtime_rate_php, 50);
    end if;
  end if;

  update public.reservations
  set status = 'completed',
      checked_out_at = v_now,
      ended_at = v_now,
      overtime_minutes = v_overtime_minutes,
      overtime_fee_php = v_overtime_fee
  where id = v_res.id;

  return jsonb_build_object(
    'outcome', 'success',
    'reservation_id', v_res.id,
    'unit_id', v_res.unit_id,
    'overtime_minutes', v_overtime_minutes,
    'overtime_fee_php', v_overtime_fee,
    'open_time_fee_php', case
      when v_res.package_duration_minutes is null and coalesce(v_res.overtime_rate_php, 0) > 0
      then greatest(1, ceil(v_elapsed_minutes::numeric / 60.0))::integer * v_res.overtime_rate_php
      else 0
    end
  );
end;
$$;

comment on function public.check_out(uuid) is
  'Checks out a checked-in Seeker from their occupied unit, computing any overtime minutes and fee past their chosen package (5-min grace, per started hour). STORY-10, STORY-17.';

revoke all on function public.check_out(uuid) from public, anon, authenticated;
grant execute on function public.check_out(uuid) to authenticated;

-- 6. Extend public.my_reservation with package & overtime fields
drop function public.my_reservation(uuid);

create function public.my_reservation(p_reservation_id uuid default null)
returns table (
  id uuid,
  status public.reservation_status,
  payment_status public.payment_status,
  fee_amount integer,
  space_id uuid,
  space_name text,
  space_address text,
  space_avatar_path text,
  unit_id uuid,
  unit_label text,
  zone_name text,
  wait_window_minutes integer,
  payment_window_ends_at timestamptz,
  wait_window_ends_at timestamptz,
  booking_token text,
  checkout_session_id text,
  checkout_url text,
  created_at timestamptz,
  checked_in_at timestamptz,
  ended_at timestamptz,
  cancelled_by_take_down boolean,
  package_id uuid,
  package_name text,
  package_duration_minutes integer,
  package_price_php integer,
  overtime_rate_php integer,
  overtime_minutes integer,
  overtime_fee_php integer
)
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_caller_id uuid;
  v_unit_id uuid;
begin
  v_caller_id := (select auth.uid());
  if v_caller_id is null then
    return;
  end if;

  if p_reservation_id is not null then
    select r.unit_id into v_unit_id
    from public.reservations r
    where r.id = p_reservation_id
      and r.seeker_id = v_caller_id;

    if v_unit_id is not null then
      perform private.record_lapses(array[v_unit_id]);
    end if;

    return query
    select
      r.id,
      r.status,
      p.status as payment_status,
      p.fee_amount,
      r.space_id,
      s.name as space_name,
      s.address as space_address,
      s.avatar_path as space_avatar_path,
      r.unit_id,
      r.unit_label,
      z.name as zone_name,
      round(extract(epoch from r.wait_window) / 60)::integer as wait_window_minutes,
      r.payment_window_ends_at,
      r.wait_window_ends_at,
      case when r.status = 'reserved' then r.booking_token else null end as booking_token,
      case when r.status = 'pending_payment' and p.status = 'pending' then p.checkout_session_id else null end as checkout_session_id,
      case when r.status = 'pending_payment' and p.status = 'pending' then p.checkout_url else null end as checkout_url,
      r.created_at,
      r.checked_in_at,
      r.ended_at,
      r.cancelled_by_take_down,
      r.package_id,
      r.package_name,
      r.package_duration_minutes,
      r.package_price_php,
      r.overtime_rate_php,
      r.overtime_minutes,
      r.overtime_fee_php
    from public.reservations r
    join public.payments p on p.reservation_id = r.id
    join public.spaces s on s.id = r.space_id
    left join public.units u on u.id = r.unit_id
    left join public.zones z on z.id = u.zone_id
    where r.id = p_reservation_id
      and r.seeker_id = v_caller_id;
  else
    select r.unit_id into v_unit_id
    from public.reservations r
    where r.seeker_id = v_caller_id
      and r.status in ('pending_payment', 'reserved', 'occupied');

    if v_unit_id is not null then
      perform private.record_lapses(array[v_unit_id]);
    end if;

    return query
    select
      r.id,
      r.status,
      p.status as payment_status,
      p.fee_amount,
      r.space_id,
      s.name as space_name,
      s.address as space_address,
      s.avatar_path as space_avatar_path,
      r.unit_id,
      r.unit_label,
      z.name as zone_name,
      round(extract(epoch from r.wait_window) / 60)::integer as wait_window_minutes,
      r.payment_window_ends_at,
      r.wait_window_ends_at,
      case when r.status = 'reserved' then r.booking_token else null end as booking_token,
      case when r.status = 'pending_payment' and p.status = 'pending' then p.checkout_session_id else null end as checkout_session_id,
      case when r.status = 'pending_payment' and p.status = 'pending' then p.checkout_url else null end as checkout_url,
      r.created_at,
      r.checked_in_at,
      r.ended_at,
      r.cancelled_by_take_down,
      r.package_id,
      r.package_name,
      r.package_duration_minutes,
      r.package_price_php,
      r.overtime_rate_php,
      r.overtime_minutes,
      r.overtime_fee_php
    from public.reservations r
    join public.payments p on p.reservation_id = r.id
    join public.spaces s on s.id = r.space_id
    left join public.units u on u.id = r.unit_id
    left join public.zones z on z.id = u.zone_id
    where r.seeker_id = v_caller_id
      and r.status in ('pending_payment', 'reserved', 'occupied');
  end if;
end;
$$;

comment on function public.my_reservation(uuid) is
  'Returns the caller''s own reservation or active hold, including package snapshot and overtime fields. STORY-09, STORY-10, STORY-17, STORY-20.';

revoke all on function public.my_reservation(uuid) from public, anon, authenticated;
grant execute on function public.my_reservation(uuid) to authenticated;

-- 7. Walk-in customer sessions table (front-desk check-in & check-out for non-app visitors)
create table public.walk_in_sessions (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces(id) on delete cascade,
  unit_id uuid not null references public.units(id) on delete cascade,
  unit_label text not null,
  customer_name text not null
    check (char_length(btrim(customer_name)) between 1 and 80),
  notes text null
    check (notes is null or char_length(notes) <= 160),
  package_id uuid null references public.space_packages(id) on delete set null,
  package_name text null,
  package_duration_minutes integer null
    check (package_duration_minutes is null or package_duration_minutes between 15 and 1440),
  package_price_php integer not null default 0
    check (package_price_php >= 0),
  overtime_rate_php integer not null default 50
    check (overtime_rate_php >= 0),
  status text not null default 'active'
    check (status in ('active', 'completed')),
  checked_in_at timestamptz not null default now(),
  checked_out_at timestamptz null,
  overtime_minutes integer not null default 0
    check (overtime_minutes >= 0),
  overtime_fee_php integer not null default 0
    check (overtime_fee_php >= 0),
  created_at timestamptz not null default now()
);

create unique index walk_in_sessions_one_active_per_unit
  on public.walk_in_sessions (unit_id)
  where (status = 'active');

create index walk_in_sessions_space_status_idx
  on public.walk_in_sessions (space_id, status, checked_in_at desc);

alter table public.walk_in_sessions enable row level security;

create policy "walk_in_sessions_select_owner_or_admin"
  on public.walk_in_sessions
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.spaces s
      where s.id = walk_in_sessions.space_id
        and s.host_id = (select auth.uid())
    )
    or (select private.has_role('admin'))
  );

grant select on public.walk_in_sessions to authenticated;

-- 8. Host front-desk walk-in check-in RPC (atomic unit occupy + timer start)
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
  -- Scalars, not a record: PL/pgSQL reads a record field even in a case branch
  -- that is not taken, and an unassigned record raises 55000 when no package is chosen.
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

  select s.id, s.host_id, s.overtime_rate_php, s.allows_open_time, s.open_time_rate_php
  into v_space
  from public.spaces s
  where s.id = v_unit.space_id;

  if v_space.id is null or v_space.host_id != v_caller_id then
    raise exception 'permission denied' using errcode = '42501';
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

-- 9. Host front-desk walk-in check-out RPC (computes overtime + releases seat atomically)
create or replace function public.check_out_walk_in(p_session_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_caller_id uuid;
  v_session record;
  v_now timestamptz;
  v_elapsed_minutes integer := 0;
  v_overtime_minutes integer := 0;
  v_overtime_fee_php integer := 0;
  v_open_time_fee_php integer := 0;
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

  select w.*, s.host_id
  into v_session
  from public.walk_in_sessions w
  join public.spaces s on s.id = w.space_id
  where w.id = p_session_id
  for update of w;

  if not found or v_session.host_id != v_caller_id then
    raise exception 'permission denied' using errcode = '42501';
  end if;

  if v_session.status != 'active' then
    raise exception 'session_ended'
      using errcode = 'P0001', hint = 'session_ended';
  end if;

  v_now := clock_timestamp();
  v_elapsed_minutes := greatest(
    0,
    floor(extract(epoch from (v_now - v_session.checked_in_at)) / 60)::integer
  );

  if v_session.package_duration_minutes is not null then
    v_overtime_minutes := greatest(0, v_elapsed_minutes - v_session.package_duration_minutes);
    if v_overtime_minutes > 5 and coalesce(v_session.overtime_rate_php, 0) > 0 then
      v_overtime_fee_php := ceil(v_overtime_minutes::numeric / 60.0)::integer * v_session.overtime_rate_php;
    end if;
  elsif coalesce(v_session.overtime_rate_php, 0) > 0 then
    v_open_time_fee_php := greatest(1, ceil(v_elapsed_minutes::numeric / 60.0))::integer * v_session.overtime_rate_php;
  end if;

  update public.walk_in_sessions
  set status = 'completed',
      checked_out_at = v_now,
      overtime_minutes = v_overtime_minutes,
      overtime_fee_php = v_overtime_fee_php
  where id = v_session.id;

  update public.units
  set host_state = 'available',
      host_updated_at = v_now
  where id = v_session.unit_id;

  return jsonb_build_object(
    'session_id', v_session.id,
    'unit_id', v_session.unit_id,
    'unit_label', v_session.unit_label,
    'customer_name', v_session.customer_name,
    'checked_in_at', v_session.checked_in_at,
    'checked_out_at', v_now,
    'elapsed_minutes', v_elapsed_minutes,
    'package_name', v_session.package_name,
    'package_duration_minutes', v_session.package_duration_minutes,
    'package_price_php', v_session.package_price_php,
    'overtime_rate_php', v_session.overtime_rate_php,
    'overtime_minutes', v_overtime_minutes,
    'overtime_fee_php', v_overtime_fee_php,
    'open_time_fee_php', v_open_time_fee_php
  );
end;
$$;

revoke all on function public.check_out_walk_in(uuid) from public, anon, authenticated;
grant execute on function public.check_out_walk_in(uuid) to authenticated;

-- 10. Unified Host-scoped active occupied sessions RPC (online Seekers + Walk-in Customers)
drop function if exists public.host_occupied_sessions(uuid);

create or replace function public.host_occupied_sessions(p_space_id uuid)
returns table (
  unit_id uuid,
  reservation_id uuid,
  session_id uuid,
  source text,
  customer_name text,
  notes text,
  checked_in_at timestamptz,
  package_name text,
  package_duration_minutes integer,
  package_price_php integer,
  overtime_rate_php integer
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_caller_id uuid;
begin
  v_caller_id := (select auth.uid());
  if v_caller_id is null or p_space_id is null then
    return;
  end if;

  if not exists (
    select 1
    from public.spaces s
    where s.id = p_space_id
      and s.host_id = v_caller_id
  ) then
    return;
  end if;

  return query
  select
    r.unit_id,
    r.id as reservation_id,
    r.id as session_id,
    'seeker'::text as source,
    p.full_name as customer_name,
    null::text as notes,
    r.checked_in_at,
    r.package_name,
    r.package_duration_minutes,
    r.package_price_php,
    r.overtime_rate_php
  from public.reservations r
  left join public.profiles p on p.id = r.seeker_id
  where r.space_id = p_space_id
    and r.status = 'occupied'
    and r.unit_id is not null

  union all

  select
    w.unit_id,
    null::uuid as reservation_id,
    w.id as session_id,
    'walk_in'::text as source,
    w.customer_name,
    w.notes,
    w.checked_in_at,
    w.package_name,
    w.package_duration_minutes,
    w.package_price_php,
    w.overtime_rate_php
  from public.walk_in_sessions w
  where w.space_id = p_space_id
    and w.status = 'active';
end;
$$;

comment on function public.host_occupied_sessions(uuid) is
  'Returns active checked-in (occupied) sessions — both online Seekers and walk-in customers — for a Host''s own Space so the occupancy board displays live stay & overtime trackers. Returns 0 rows for non-owners.';

revoke all on function public.host_occupied_sessions(uuid) from public, anon, authenticated;
grant execute on function public.host_occupied_sessions(uuid) to authenticated;
