-- Dedicated Space Profile Picture / Logo support (separate from space-photos gallery).
-- Adds nullable public.spaces.avatar_path, creates the public space-avatars storage bucket
-- with Host-scoped RLS policies mirroring 20261102184943_space_photos.sql (D-063), grants
-- column-level insert/update on avatar_path to authenticated, and exposes avatar_path /
-- space_avatar_path in discovery_spaces(), my_reservation_history(), and my_reservation().

-- 1. Column & Host column grants on public.spaces
alter table public.spaces
  add column avatar_path text;

comment on column public.spaces.avatar_path is
  'Optional square Space profile picture/logo path in the space-avatars bucket (<space_id>/<filename>), separate from venue gallery photos in space-photos.';

grant insert (avatar_path) on table public.spaces to authenticated;
grant update (avatar_path) on table public.spaces to authenticated;

-- 2. Dedicated public storage bucket: space-avatars (5 MB cap; JPEG, PNG, WebP)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'space-avatars',
  'space-avatars',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

-- Storage RLS policies scoped strictly to space-avatars (one folder deep: <space_id>/<filename>).
create policy "space_avatars: list avatars of visible spaces"
  on storage.objects
  for select
  to anon, authenticated
  using (
    bucket_id = 'space-avatars'
    and exists (
      select 1 from public.spaces s
      where s.id::text = (storage.foldername(objects.name))[1]
        and (
          s.status = 'verified'
          or s.host_id = (select auth.uid())
          or (select private.has_role('admin'))
        )
    )
  );

create policy "space_avatars: hosts upload avatars to own spaces"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'space-avatars'
    and array_length(storage.foldername(objects.name), 1) = 1
    and exists (
      select 1 from public.spaces s
      where s.id::text = (storage.foldername(objects.name))[1]
        and s.host_id = (select auth.uid())
    )
  );

create policy "space_avatars: hosts update avatars in own spaces"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'space-avatars'
    and exists (
      select 1 from public.spaces s
      where s.id::text = (storage.foldername(objects.name))[1]
        and s.host_id = (select auth.uid())
    )
  )
  with check (
    bucket_id = 'space-avatars'
    and array_length(storage.foldername(objects.name), 1) = 1
    and exists (
      select 1 from public.spaces s
      where s.id::text = (storage.foldername(objects.name))[1]
        and s.host_id = (select auth.uid())
    )
  );

create policy "space_avatars: hosts delete avatars from own spaces"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'space-avatars'
    and exists (
      select 1 from public.spaces s
      where s.id::text = (storage.foldername(objects.name))[1]
        and s.host_id = (select auth.uid())
    )
  );

-- 3. Update public.discovery_spaces() to include avatar_path alongside cover_photo_path.
drop function public.discovery_spaces();

create function public.discovery_spaces()
returns table (
  id uuid,
  name text,
  description text,
  address text,
  opens_at time,
  closes_at time,
  latitude double precision,
  longitude double precision,
  price_tier public.price_tier,
  curated_tags jsonb,
  custom_tags text[],
  unit_types public.unit_type[],
  review_count integer,
  avg_overall numeric,
  cover_photo_path text,
  avatar_path text
)
language sql
stable
security invoker
set search_path = ''
as $$
  with verified_spaces as (
    select
      s.id,
      s.name,
      s.description,
      s.address,
      s.opens_at,
      s.closes_at,
      s.latitude,
      s.longitude,
      s.price_tier,
      s.avatar_path
    from public.spaces s
    where s.status = 'verified'
  ),
  curated_by_space as (
    select
      sct.space_id,
      jsonb_agg(
        jsonb_build_object(
          'id', ct.id,
          'label', ct.label,
          'category', ct.category
        )
        order by ct.category, ct.display_order, ct.label
      ) as curated_tags
    from public.space_curated_tags sct
    join public.curated_tags ct on ct.id = sct.tag_id
    where sct.space_id in (select vs.id from verified_spaces vs)
    group by sct.space_id
  ),
  custom_by_space as (
    select
      cu.space_id,
      array_agg(cu.name order by cu.created_at, cu.id) as custom_tags
    from public.space_custom_tags cu
    where cu.space_id in (select vs.id from verified_spaces vs)
    group by cu.space_id
  ),
  unit_types_by_space as (
    select
      u.space_id,
      array_agg(distinct u.unit_type order by u.unit_type) as unit_types
    from public.units u
    where u.space_id in (select vs.id from verified_spaces vs)
    group by u.space_id
  ),
  reviews_by_space as (
    select
      r.space_id,
      count(r.id)::integer as review_count,
      avg((r.quietness + r.wifi_reliability + r.cleanliness + r.comfort) / 4.0) as avg_overall
    from public.reviews r
    where r.space_id in (select vs.id from verified_spaces vs)
      and r.status = 'visible'
    group by r.space_id
  ),
  covers_by_space as (
    select distinct on ((storage.foldername(o.name))[1])
      (storage.foldername(o.name))[1] as space_id_text,
      o.name as cover_photo_path
    from storage.objects o
    where o.bucket_id = 'space-photos'
      and array_length(storage.foldername(o.name), 1) = 1
      and (storage.foldername(o.name))[1] in (select vs.id::text from verified_spaces vs)
      and split_part(o.name, '/', 2) <> ''
      and left(split_part(o.name, '/', 2), 1) <> '.'
    order by
      (storage.foldername(o.name))[1],
      o.created_at asc nulls last,
      o.name asc
  )
  select
    vs.id,
    vs.name,
    vs.description,
    vs.address,
    vs.opens_at,
    vs.closes_at,
    vs.latitude,
    vs.longitude,
    vs.price_tier,
    coalesce(ct.curated_tags, '[]'::jsonb) as curated_tags,
    coalesce(cu.custom_tags, '{}'::text[]) as custom_tags,
    coalesce(ut.unit_types, '{}'::public.unit_type[]) as unit_types,
    coalesce(rv.review_count, 0) as review_count,
    rv.avg_overall,
    cv.cover_photo_path,
    vs.avatar_path
  from verified_spaces vs
  left join curated_by_space ct on ct.space_id = vs.id
  left join custom_by_space cu on cu.space_id = vs.id
  left join unit_types_by_space ut on ut.space_id = vs.id
  left join reviews_by_space rv on rv.space_id = vs.id
  left join covers_by_space cv on cv.space_id_text = vs.id::text
  order by vs.name asc, vs.id asc;
$$;

comment on function public.discovery_spaces() is
  'Public discovery catalog for /spaces: Verified Spaces with tags, unit types, visible review summary, oldest cover photo path, and avatar path (STORY-08, D-055, D-063, D-076).';

revoke all on function public.discovery_spaces() from public, anon, authenticated;
grant execute on function public.discovery_spaces() to anon, authenticated;

-- 4. Update public.my_reservation_history(integer, integer) to include space_avatar_path.
drop function public.my_reservation_history(integer, integer);

create function public.my_reservation_history(
  p_page_size integer default 20,
  p_page_offset integer default 0
)
returns table (
  reservation_id uuid,
  reservation_status public.reservation_status,
  created_at timestamptz,
  checked_in_at timestamptz,
  ended_at timestamptz,
  space_id uuid,
  space_name text,
  space_listed boolean,
  space_avatar_path text,
  unit_id uuid,
  unit_label text,
  payment_status public.payment_status,
  fee_amount integer,
  refunded_at timestamptz,
  review_id uuid,
  review_status public.review_status
)
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_caller_id uuid;
  v_page_size integer;
  v_page_offset integer;
  v_unit_ids uuid[];
begin
  v_caller_id := (select auth.uid());
  if v_caller_id is null then
    raise exception 'permission denied'
      using errcode = '42501';
  end if;

  v_page_size := greatest(1, least(coalesce(p_page_size, 20), 101));
  v_page_offset := greatest(0, coalesce(p_page_offset, 0));

  select coalesce(array_agg(distinct r.unit_id), '{}')
  into v_unit_ids
  from public.reservations r
  where r.seeker_id = v_caller_id
    and r.status in ('pending_payment', 'reserved', 'occupied')
    and r.unit_id is not null;

  if coalesce(array_length(v_unit_ids, 1), 0) > 0 then
    perform private.record_lapses(v_unit_ids);
  end if;

  return query
  select
    r.id,
    r.status,
    r.created_at,
    r.checked_in_at,
    r.ended_at,
    s.id,
    s.name,
    (s.status = 'verified'),
    s.avatar_path,
    r.unit_id,
    r.unit_label,
    p.status,
    p.fee_amount,
    p.refunded_at,
    rv.id,
    rv.status
  from public.reservations r
  join public.payments p on p.reservation_id = r.id
  join public.spaces s on s.id = r.space_id
  left join public.reviews rv
    on rv.reservation_id = r.id
   and r.checked_in_at is not null
  where r.seeker_id = v_caller_id
    and r.status in ('expired', 'no_show', 'completed', 'cancelled')
    and p.status <> 'pending'
  order by r.created_at desc, r.id desc
  limit v_page_size
  offset v_page_offset;
end;
$$;

comment on function public.my_reservation_history(integer, integer) is
  'Returns the caller''s paid, ended reservations newest first, including space_avatar_path, recording lapses first. STORY-16 (D-047, D-052, D-055, D-080, D-081).';

revoke all on function public.my_reservation_history(integer, integer)
  from public, anon, authenticated;
grant execute on function public.my_reservation_history(integer, integer)
  to authenticated;

-- 5. Update public.my_reservation(uuid) to include space_avatar_path.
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
  cancelled_by_take_down boolean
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
      r.cancelled_by_take_down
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
      r.cancelled_by_take_down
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
  'Returns the caller''s own reservation or active hold, including space_avatar_path, checked_in_at and cancelled_by_take_down. STORY-09, STORY-10, STORY-20 (D-047, D-057, D-085).';

revoke all on function public.my_reservation(uuid) from public, anon, authenticated;
grant execute on function public.my_reservation(uuid) to authenticated;
