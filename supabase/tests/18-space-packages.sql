begin;

select plan(10);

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

-- 7. Owning Host can check in a walk-in customer on an available unit and see it in host_occupied_sessions
select tests.authenticate_as('host@example.test');
do $$
declare
  v_unit_id uuid;
  v_pkg_id uuid;
  v_res jsonb;
begin
  select u.id into v_unit_id
  from public.units u
  join public.spaces s on s.id = u.space_id
  where s.status = 'verified' and u.host_state = 'available'
  limit 1;

  select id into v_pkg_id from public.space_packages where name = 'Half Day' limit 1;

  v_res := public.check_in_walk_in(v_unit_id, 'Juan Dela Cruz', v_pkg_id, 'Student ID');
  if (v_res->>'customer_name') != 'Juan Dela Cruz' then
    raise exception 'unexpected walk-in customer name';
  end if;
end $$;

select is(
  (
    select count(*)::integer
    from public.host_occupied_sessions(
      (select id from public.spaces where status = 'verified' limit 1)
    )
    where source = 'walk_in' and customer_name = 'Juan Dela Cruz'
  ),
  1,
  'owning Host sees active walk-in session in host_occupied_sessions'
);

-- 8. Negative RLS: Seeker sees 0 rows in walk_in_sessions and cannot check in a walk-in
select tests.authenticate_as('seeker@example.test');
select is(
  (select count(*)::integer from public.walk_in_sessions),
  0,
  'Seeker sees 0 rows in walk_in_sessions'
);

select throws_ok(
  $$
    select public.check_in_walk_in(
      (select id from public.units limit 1),
      'Unauthorized Visitor',
      null,
      null
    )
  $$,
  '42501',
  null,
  'Seeker cannot call check_in_walk_in'
);

-- 10. Opt-in Open-time guard: Host cannot check in with null package when packages exist and allows_open_time = false
select tests.authenticate_as('host@example.test');
select throws_ok(
  $$
    select public.check_in_walk_in(
      (
        select u.id
        from public.units u
        join public.spaces s on s.id = u.space_id
        where s.status = 'verified' and u.host_state = 'available'
        limit 1
      ),
      'Walk-In Without Package',
      null,
      null
    )
  $$,
  'P0001',
  'invalid_package',
  'check_in_walk_in rejects null package when Space has packages and allows_open_time is false'
);

select * from finish();
rollback;
