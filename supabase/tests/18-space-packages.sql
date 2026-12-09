-- Rate packages, Open-time and walk-in sessions (#504): `public.space_packages`,
-- `public.walk_in_sessions`, `hold_unit`'s `p_package_id`, `check_in_walk_in` and
-- `host_occupied_sessions`.
--
-- Seed accounts and Spaces (supabase/seed.sql):
--   admin   a0000000-0000-4000-8000-000000000001
--   host    b0000000-0000-4000-8000-000000000001  Kapihan Study Hall (e...01, verified),
--                                                 Kapihan Night Desk (e...02, pending)
--   host2   b0000000-0000-4000-8000-000000000002  Sulok (e...03, verified, open 24 hours)
--   seeker  c0000000-0000-4000-8000-000000000001
-- Units: Kapihan S7 f...07, S8 f...08 (walk-ins); Sulok U3 f...19 (holds; 24 hours, so
-- the test passes at any time of day).

begin;
create extension if not exists pgtap with schema extensions;
select plan(21);

-- ---------------------------------------------------------------------------
-- Packages: the owning Host writes, everyone reads a Verified Space's
-- ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims =
  '{"sub": "b0000000-0000-4000-8000-000000000001", "role": "authenticated"}';

select lives_ok(
  $$
    insert into public.space_packages
      (id, space_id, category, name, duration_minutes, price_php, subtitle, position)
    values
      ('18000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000001',
       'Standard Desk', 'Half Day', 240, 180, '4-hour access, anytime', 0),
      ('18000000-0000-4000-8000-000000000002', 'e0000000-0000-4000-8000-000000000002',
       'Standard Desk', 'Pending Pkg', 60, 50, null, 0)
  $$,
  'the owning Host adds packages to their Verified and Pending Spaces'
);

select lives_ok(
  $$
    update public.spaces
    set overtime_rate_php = 70
    where id = 'e0000000-0000-4000-8000-000000000001'
  $$,
  'the owning Host may set their Space''s overtime rate (column grant)'
);

set local request.jwt.claims =
  '{"sub": "b0000000-0000-4000-8000-000000000002", "role": "authenticated"}';

select throws_ok(
  $$
    insert into public.space_packages (space_id, category, name, duration_minutes, price_php)
    values ('e0000000-0000-4000-8000-000000000001', 'Standard Desk', 'Stolen', 60, 1)
  $$,
  '42501',
  null,
  'another Host cannot add a package to someone else''s Space'
);

update public.space_packages set price_php = 1
where id = '18000000-0000-4000-8000-000000000001';

set local role postgres;
select is(
  (select price_php from public.space_packages
   where id = '18000000-0000-4000-8000-000000000001'),
  180,
  'another Host''s update to a package changes nothing'
);

set local role authenticated;
set local request.jwt.claims =
  '{"sub": "c0000000-0000-4000-8000-000000000001", "role": "authenticated"}';

select is(
  (select count(*)::integer from public.space_packages
   where id = '18000000-0000-4000-8000-000000000001'),
  1,
  'a Seeker reads the packages of a Verified Space'
);

select is(
  (select count(*)::integer from public.space_packages
   where id = '18000000-0000-4000-8000-000000000002'),
  0,
  'a Seeker sees no packages of a Pending Space'
);

select throws_ok(
  $$
    insert into public.space_packages (space_id, category, name, duration_minutes, price_php)
    values ('e0000000-0000-4000-8000-000000000001', 'Standard Desk', 'Illegal', 60, 50)
  $$,
  '42501',
  null,
  'a Seeker cannot add a package'
);

select is(
  (select count(*)::integer
   from public.host_occupied_sessions('e0000000-0000-4000-8000-000000000001')),
  0,
  'a Seeker gets no rows from host_occupied_sessions'
);

set local request.jwt.claims =
  '{"sub": "a0000000-0000-4000-8000-000000000001", "role": "authenticated"}';

select is(
  (select count(*)::integer from public.space_packages
   where id = '18000000-0000-4000-8000-000000000002'),
  1,
  'an Administrator reads a Pending Space''s packages for inspection'
);

-- ---------------------------------------------------------------------------
-- Walk-in sessions (Kapihan has a package and, so far, no Open-time)
-- ---------------------------------------------------------------------------
set local request.jwt.claims =
  '{"sub": "b0000000-0000-4000-8000-000000000001", "role": "authenticated"}';

select is(
  public.check_in_walk_in(
    'f0000000-0000-4000-8000-000000000007', 'Juan Dela Cruz',
    '18000000-0000-4000-8000-000000000001', 'Student ID'
  ) ->> 'package_name',
  'Half Day',
  'the owning Host checks a walk-in into S7 on a package'
);

select is(
  (select count(*)::integer
   from public.host_occupied_sessions('e0000000-0000-4000-8000-000000000001')
   where source = 'walk_in' and customer_name = 'Juan Dela Cruz'),
  1,
  'the owning Host sees the walk-in in host_occupied_sessions'
);

select throws_ok(
  $$
    select public.check_in_walk_in(
      'f0000000-0000-4000-8000-000000000008', 'Walk-In Without Package', null, null
    )
  $$,
  'P0001',
  'invalid_package',
  'a walk-in needs a package when the Space has packages and no Open-time'
);

select throws_ok(
  $$
    insert into public.walk_in_sessions
      (space_id, unit_id, unit_label, customer_name, status, checked_in_at)
    values ('e0000000-0000-4000-8000-000000000001', 'f0000000-0000-4000-8000-000000000008',
            'S8', 'Direct insert', 'active', now())
  $$,
  '42501',
  null,
  'even the owning Host cannot write walk_in_sessions directly'
);

update public.spaces
set allows_open_time = true, open_time_rate_php = 60
where id = 'e0000000-0000-4000-8000-000000000001';

select is(
  (public.check_in_walk_in(
    'f0000000-0000-4000-8000-000000000008', 'Open-time Guest', null, null
  ) ->> 'overtime_rate_php')::integer,
  60,
  'with Open-time on, a walk-in without a package checks in at the Open-time rate'
);

set local request.jwt.claims =
  '{"sub": "b0000000-0000-4000-8000-000000000002", "role": "authenticated"}';

select is(
  (select count(*)::integer from public.walk_in_sessions),
  0,
  'another Host sees no walk-in sessions of someone else''s Space'
);

set local request.jwt.claims =
  '{"sub": "c0000000-0000-4000-8000-000000000001", "role": "authenticated"}';

select is(
  (select count(*)::integer from public.walk_in_sessions),
  0,
  'a Seeker sees no walk-in sessions'
);

select throws_ok(
  $$
    select public.check_in_walk_in(
      'f0000000-0000-4000-8000-000000000008', 'Unauthorized Visitor', null, null
    )
  $$,
  '42501',
  null,
  'a Seeker cannot check a walk-in in'
);

-- ---------------------------------------------------------------------------
-- Holds on a Space with packages (Sulok, 24 hours)
-- ---------------------------------------------------------------------------
set local request.jwt.claims =
  '{"sub": "b0000000-0000-4000-8000-000000000002", "role": "authenticated"}';

insert into public.space_packages
  (id, space_id, category, name, duration_minutes, price_php, position)
values
  ('18000000-0000-4000-8000-000000000003', 'e0000000-0000-4000-8000-000000000003',
   'Standard Desk', 'Two Hours', 120, 90, 0);

set local request.jwt.claims =
  '{"sub": "c0000000-0000-4000-8000-000000000001", "role": "authenticated"}';

select throws_ok(
  $$ select * from public.hold_unit('f0000000-0000-4000-8000-000000000019', 30) $$,
  'P0001',
  'invalid_package',
  'a hold needs a package when the Space has packages and no Open-time'
);

select is(
  (select m.package_name
   from public.hold_unit(
     'f0000000-0000-4000-8000-000000000019', 30, '18000000-0000-4000-8000-000000000003'
   ) h
   cross join lateral public.my_reservation(h.reservation_id) m),
  'Two Hours',
  'a hold on a package copies the package onto the reservation (read by my_reservation)'
);

set local role postgres;
select is(
  (select p.fee_amount
   from public.payments p
   join public.reservations r on r.id = p.reservation_id
   where r.unit_id = 'f0000000-0000-4000-8000-000000000019'
     and r.status = 'pending_payment'),
  9000,
  'the hold''s payment is the package price in centavos'
);

-- [H5] Non-Verified Space cannot run walk-in check-ins
-- Seed a unit on Kapihan Night Desk (e...02, pending) as postgres, then call
-- check_in_walk_in as its owning Host (b...01).
set local role postgres;
insert into public.zones (id, space_id, name, position)
values ('18000000-0000-4000-8000-000000000090', 'e0000000-0000-4000-8000-000000000002', 'Pending Zone', 0);

insert into public.units (id, space_id, zone_id, unit_type, label, capacity, grid_row, grid_col, col_span)
values ('18000000-0000-4000-8000-000000000091', 'e0000000-0000-4000-8000-000000000002', '18000000-0000-4000-8000-000000000090', 'seat', 'P1', null, 0, 0, 1);

set local role authenticated;
set local request.jwt.claims =
  '{"sub": "b0000000-0000-4000-8000-000000000001", "role": "authenticated"}';

select throws_ok(
  $$
    select public.check_in_walk_in(
      '18000000-0000-4000-8000-000000000091', 'Walk-In Guest', null, null
    )
  $$,
  'P0001',
  'space_not_verified',
  'a Host cannot check a walk-in into a Pending Space (H5)'
);

select * from finish();
rollback;
