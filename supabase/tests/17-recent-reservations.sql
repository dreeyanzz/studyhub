-- STORY-17 (#485): the Seeker's latest reservations for the notification bell
-- (`public.my_recent_reservations`, D-047).
--
-- Seed accounts:
--   seeker  c0000000-0000-4000-8000-000000000001  Sam Dela Cruz (0 seeded reservations)
--   seeker2 c0000000-0000-4000-8000-000000000002  Rina Bautista (2 seeded completed visits)
-- Made here, all Sam's (17000000-...):
--   01: cancelled, payment pending (an unpaid cancelled hold)          4 h ago
--   02: expired, payment pending (an unpaid lapsed hold)               3 h ago
--   03: completed, paid                                                2 h ago
--   04: pending_payment whose payment window passed (lapses on read)   5 h ago

begin;
create extension if not exists pgtap with schema extensions;
select plan(10);

-- ---------------------------------------------------------------------------
-- 0. Fixtures, as postgres
-- ---------------------------------------------------------------------------
set local role postgres;

insert into public.reservations (
  id, seeker_id, space_id, unit_id, unit_label, status, wait_window,
  payment_window_ends_at, wait_window_ends_at, booking_token,
  checked_in_at, checked_out_at, ended_at, created_at, updated_at
) values
  ('17000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000001',
   'e0000000-0000-4000-8000-000000000001', 'f0000000-0000-4000-8000-000000000001', 'S1',
   'cancelled', interval '30 minutes', now() - interval '4 hours', null, null,
   null, null, now() - interval '4 hours', now() - interval '250 minutes', now() - interval '4 hours'),
  ('17000000-0000-4000-8000-000000000002', 'c0000000-0000-4000-8000-000000000001',
   'e0000000-0000-4000-8000-000000000001', 'f0000000-0000-4000-8000-000000000002', 'S2',
   'expired', interval '30 minutes', now() - interval '3 hours', null, null,
   null, null, now() - interval '3 hours', now() - interval '190 minutes', now() - interval '3 hours'),
  ('17000000-0000-4000-8000-000000000003', 'c0000000-0000-4000-8000-000000000001',
   'e0000000-0000-4000-8000-000000000001', 'f0000000-0000-4000-8000-000000000003', 'S3',
   'completed', interval '30 minutes', now() - interval '170 minutes', now() - interval '150 minutes',
   'RCT000000003', now() - interval '160 minutes', now() - interval '2 hours',
   now() - interval '2 hours', now() - interval '3 hours', now() - interval '2 hours'),
  ('17000000-0000-4000-8000-000000000004', 'c0000000-0000-4000-8000-000000000001',
   'e0000000-0000-4000-8000-000000000001', 'f0000000-0000-4000-8000-000000000004', 'S4',
   'pending_payment', interval '30 minutes', now() - interval '270 minutes', null, null,
   null, null, null, now() - interval '5 hours', now() - interval '5 hours');

insert into public.payments (
  id, reservation_id, status, fee_amount, external_payment_id, paid_at
) values
  ('27000000-0000-4000-8000-000000000001', '17000000-0000-4000-8000-000000000001',
   'pending', 2500, null, null),
  ('27000000-0000-4000-8000-000000000002', '17000000-0000-4000-8000-000000000002',
   'pending', 2500, null, null),
  ('27000000-0000-4000-8000-000000000003', '17000000-0000-4000-8000-000000000003',
   'paid', 2500, 'pi_recent_3', now() - interval '165 minutes'),
  ('27000000-0000-4000-8000-000000000004', '17000000-0000-4000-8000-000000000004',
   'pending', 2500, null, null);

-- ---------------------------------------------------------------------------
-- 1. A Seeker reads their own latest reservations, unpaid ones included
-- ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims =
  '{"sub": "c0000000-0000-4000-8000-000000000001", "role": "authenticated"}';

select is(
  array(select reservation_id from public.my_recent_reservations()),
  array[
    '17000000-0000-4000-8000-000000000004',
    '17000000-0000-4000-8000-000000000003',
    '17000000-0000-4000-8000-000000000002',
    '17000000-0000-4000-8000-000000000001'
  ]::uuid[],
  'a Seeker reads their latest reservations, newest change first, unpaid ended holds included'
);

select results_eq(
  $$select reservation_status::text, payment_status::text, space_name, unit_label
    from public.my_recent_reservations()$$,
  $$values
    ('expired', 'pending', 'Kapihan Study Hall', 'S4'),
    ('completed', 'paid', 'Kapihan Study Hall', 'S3'),
    ('expired', 'pending', 'Kapihan Study Hall', 'S2'),
    ('cancelled', 'pending', 'Kapihan Study Hall', 'S1')$$,
  'each row carries its status, payment status, Space and unit; the passed window reads expired (D-047)'
);

select is(
  (select count(*)::integer from public.my_recent_reservations(0)),
  1,
  'a limit below 1 clamps to 1'
);

select is(
  (select count(*)::integer from public.my_recent_reservations(null)),
  4,
  'a null limit falls back to the default of 5 (Sam has 4)'
);

-- ---------------------------------------------------------------------------
-- 2. The wrong user gets zero of Sam's rows
-- ---------------------------------------------------------------------------
set local request.jwt.claims =
  '{"sub": "c0000000-0000-4000-8000-000000000002", "role": "authenticated"}';

select is(
  (select count(*)::integer from public.my_recent_reservations()
    where reservation_id::text like '17000000-%'),
  0,
  'another Seeker gets 0 of Sam''s reservations'
);

select is(
  (select count(*)::integer from public.my_recent_reservations()),
  2,
  'that Seeker still reads their own 2 seeded visits'
);

set local request.jwt.claims =
  '{"sub": "a0000000-0000-4000-8000-000000000001", "role": "authenticated"}';

select is(
  (select count(*)::integer from public.my_recent_reservations()),
  0,
  'an Administrator gets 0 rows of anyone else''s reservations'
);

set local request.jwt.claims = '{}';

select throws_ok(
  $$select * from public.my_recent_reservations()$$,
  '42501', null,
  'an authenticated session with no caller id cannot run my_recent_reservations'
);

set local role anon;
set local request.jwt.claims = '{}';

select throws_ok(
  $$select * from public.my_recent_reservations()$$,
  '42501', null,
  'a signed-out visitor cannot run my_recent_reservations'
);

-- ---------------------------------------------------------------------------
-- 3. The right user still cannot write: the function grants no table access
-- ---------------------------------------------------------------------------
set local role postgres;

select ok(
  not has_table_privilege('authenticated', 'public.reservations', 'select, insert, update, delete')
    and not has_table_privilege('authenticated', 'public.payments', 'select, insert, update, delete'),
  'authenticated still has no direct read or write on reservations or payments'
);

select * from finish();
rollback;
