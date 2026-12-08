begin;

select plan(6);

-- Test accounts from seed.sql:
-- host@example.test owns Kapihan Study Hall (verified) and Kapihan Night Desk (pending)
-- seeker@example.test is a Seeker
-- admin@example.test is an Administrator

-- 1. Owning Host can insert a package for their own Space
select tests.authenticate_as('host@example.test');

with host_space as (
  select id from public.spaces where status = 'verified' limit 1
)
insert into public.space_packages (space_id, category, name, duration_minutes, price_php, subtitle, position)
select id, 'Standard Desk', 'Half Day', 240, 180, '4-hour access, anytime', 0
from host_space;

select is(
  (select count(*)::integer from public.space_packages where name = 'Half Day'),
  1,
  'owning Host can insert a package for their Space'
);

-- 2. Seeker can read packages of a Verified Space
select tests.authenticate_as('seeker@example.test');

select is(
  (select count(*)::integer from public.space_packages where name = 'Half Day'),
  1,
  'Seeker can read packages of a Verified Space'
);

-- 3. Negative RLS: Seeker cannot insert a package
select throws_ok(
  $$
    insert into public.space_packages (space_id, category, name, duration_minutes, price_php)
    select id, 'Standard Desk', 'Illegal', 60, 50 from public.spaces where status = 'verified' limit 1
  $$,
  '42501',
  null,
  'Seeker cannot insert space_packages'
);

-- 4. Negative RLS: Seeker gets 0 rows for Pending Space packages
select tests.authenticate_as('host@example.test');
insert into public.space_packages (space_id, category, name, duration_minutes, price_php)
select id, 'Standard Desk', 'Pending Pkg', 60, 50 from public.spaces where status = 'pending' limit 1;

select tests.authenticate_as('seeker@example.test');
select is(
  (select count(*)::integer from public.space_packages where name = 'Pending Pkg'),
  0,
  'Seeker sees 0 packages for a Pending Space'
);

-- 5. Negative RLS: Seeker gets 0 rows from host_occupied_sessions
select is(
  (
    select count(*)::integer
    from public.host_occupied_sessions(
      (select id from public.spaces where status = 'verified' limit 1)
    )
  ),
  0,
  'non-owner gets 0 rows from host_occupied_sessions'
);

-- 6. Admin can read Pending Space packages
select tests.authenticate_as('admin@example.test');
select is(
  (select count(*)::integer from public.space_packages where name = 'Pending Pkg'),
  1,
  'Administrator can read Pending Space packages for inspection'
);

select * from finish();
rollback;
