create extension if not exists btree_gist with schema extensions;

-- A slot can be held by one pending or approved item at a time.
alter table public.reservation_items add constraint no_overlap
  exclude using gist (facility_id with =, period with &&)
  where (status in ('pending', 'approved'));

create sequence public.reservation_code_seq;

-- Trigger functions are not meant to be called over the API.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.set_updated_at() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- create_reservation
-- ---------------------------------------------------------------------------
create function public.create_reservation(
  p_booking_date date,
  p_items jsonb,
  p_payment_ref text default null
) returns table (id uuid, code text, total_php numeric)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_uid uuid := auth.uid();
  v_role public.user_role;
  v_today date := (now() at time zone 'Asia/Manila')::date;
  v_item jsonb;
  v_fac public.facilities;
  v_hours public.facility_hours;
  v_start timestamptz;
  v_end timestamptz;
  v_local timestamp;
  v_s_min int;
  v_opens_min int;
  v_closes_min int;
  v_subtotal numeric := 0;
  v_pct numeric;
  v_discount numeric;
  v_total numeric;
  v_status public.reservation_status;
  v_pay public.payment_status;
  v_res_id uuid;
  v_code text;
  r record;
begin
  if v_uid is null then
    raise exception 'NOT_SIGNED_IN: sign in first';
  end if;
  select p.role into v_role from public.profiles p where p.id = v_uid;
  if not found then
    raise exception 'NOT_SIGNED_IN: no profile for this user';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'EMPTY: pick at least one block';
  end if;

  if p_booking_date is null or p_booking_date < v_today or p_booking_date > v_today + 13 then
    raise exception 'OUT_OF_WINDOW: you can book up to 14 days ahead';
  end if;

  for v_item in select e from jsonb_array_elements(p_items) as e loop
    v_start := (v_item ->> 'start')::timestamptz;
    v_end := (v_item ->> 'end')::timestamptz;

    select * into v_fac from public.facilities f where f.id = (v_item ->> 'facility_id')::uuid;
    if not found or v_fac.status <> 'available' then
      raise exception 'FACILITY_UNAVAILABLE: this facility is not taking bookings';
    end if;

    select * into v_hours from public.facility_hours h
      where h.facility_id = v_fac.id and h.weekday = extract(dow from p_booking_date)::int;
    if not found then
      raise exception 'OUTSIDE_HOURS: closed that day';
    end if;

    v_local := v_start at time zone 'Asia/Manila';
    v_s_min := (extract(hour from v_local) * 60 + extract(minute from v_local))::int;
    v_opens_min := (extract(hour from v_hours.opens) * 60 + extract(minute from v_hours.opens))::int;
    v_closes_min := (extract(hour from v_hours.closes) * 60 + extract(minute from v_hours.closes))::int;
    if v_local::date <> p_booking_date
       or date_trunc('minute', v_local) <> v_local
       or v_end - v_start <> make_interval(mins => v_hours.block_minutes)
       or v_s_min < v_opens_min
       or v_s_min + v_hours.block_minutes > v_closes_min
       or (v_s_min - v_opens_min) % v_hours.block_minutes <> 0 then
      raise exception 'OUTSIDE_HOURS: that is not a bookable block';
    end if;

    if v_start <= now() then
      raise exception 'PAST: that block has already started';
    end if;

    if exists (
      select 1 from public.facility_blocks b
      where b.facility_id = v_fac.id and b.period && tstzrange(v_start, v_end)
    ) then
      raise exception 'BLOCKED: the facility is closed then';
    end if;

    v_subtotal := v_subtotal + coalesce(v_fac.rate_php, 0);
  end loop;

  -- At most 2 blocks per facility per user per date, counting what is already booked.
  for r in
    select (e ->> 'facility_id')::uuid as facility_id, count(*) as n
    from jsonb_array_elements(p_items) as e
    group by 1
  loop
    if r.n + (
      select count(*) from public.reservation_items i
      join public.reservations res on res.id = i.reservation_id
      where res.user_id = v_uid
        and res.booking_date = p_booking_date
        and i.facility_id = r.facility_id
        and i.status in ('pending', 'approved', 'completed')
    ) > 2 then
      raise exception 'LIMIT_EXCEEDED: at most 4 hours per court per day';
    end if;
  end loop;

  v_pct := case v_role when 'student' then 0 when 'staff' then 0.2 else 1 end;
  v_subtotal := round(v_subtotal, 2);
  v_discount := round(v_subtotal * v_pct, 2);
  v_total := v_subtotal - v_discount;

  v_status := case when v_role = 'admin' then 'approved' else 'pending' end;
  v_pay := case
    when v_total = 0 then 'not_required'
    when coalesce(btrim(p_payment_ref), '') <> '' then 'submitted'
    else 'unpaid'
  end;
  v_code := 'USP-' || to_char(p_booking_date, 'MMDD') || '-'
    || lpad((nextval('public.reservation_code_seq') % 1000)::text, 3, '0');

  insert into public.reservations as res (
    code, user_id, status, booking_date, subtotal_php, discount_php, total_php,
    payment_status, payment_ref, decided_by, decided_at
  ) values (
    v_code, v_uid, v_status, p_booking_date, v_subtotal, v_discount, v_total,
    v_pay, nullif(btrim(p_payment_ref), ''),
    case when v_status = 'approved' then v_uid end,
    case when v_status = 'approved' then now() end
  ) returning res.id into v_res_id;

  -- An overlap raises SQLSTATE 23P01 here.
  insert into public.reservation_items (reservation_id, facility_id, period, status)
  select v_res_id, (e ->> 'facility_id')::uuid,
         tstzrange((e ->> 'start')::timestamptz, (e ->> 'end')::timestamptz), v_status
  from jsonb_array_elements(p_items) as e;

  if v_status = 'approved' then
    insert into public.check_in_tokens (reservation_id, token)
    values (v_res_id, encode(extensions.gen_random_bytes(16), 'hex'));
  end if;

  insert into public.audit_log (actor_id, action, entity, entity_id, details)
  values (v_uid, 'reservation.create', 'reservation', v_res_id,
          jsonb_build_object('code', v_code, 'total', v_total, 'items', jsonb_array_length(p_items)));

  return query select v_res_id, v_code, v_total;
end $$;

-- ---------------------------------------------------------------------------
-- get_availability: per facility and block, never any user data
-- ---------------------------------------------------------------------------
create function public.get_availability(p_date date)
returns table (facility_id uuid, slug text, block_start timestamptz, block_end timestamptz, state text)
language sql security definer stable set search_path = '' as $$
  select x.facility_id, x.slug, x.block_start, x.block_end, x.state from (
    with slots as (
      select f.id as fid, f.slug as fslug, f.sort as fsort,
             ((p_date::timestamp + make_interval(mins => s)) at time zone 'Asia/Manila') as bs,
             ((p_date::timestamp + make_interval(mins => s + h.block_minutes)) at time zone 'Asia/Manila') as be
      from public.facilities f
      join public.facility_hours h
        on h.facility_id = f.id and h.weekday = extract(dow from p_date)::int
      cross join lateral generate_series(
        (extract(hour from h.opens) * 60 + extract(minute from h.opens))::int,
        (extract(hour from h.closes) * 60 + extract(minute from h.closes))::int - h.block_minutes,
        h.block_minutes
      ) as s
      where f.status = 'available'
    )
    select sl.fid as facility_id, sl.fslug as slug, sl.bs as block_start, sl.be as block_end,
      case
        when sl.bs <= now() then 'past'
        when exists (select 1 from public.facility_blocks b
                     where b.facility_id = sl.fid and b.period && tstzrange(sl.bs, sl.be)) then 'blocked'
        when exists (select 1 from public.reservation_items i
                     where i.facility_id = sl.fid and i.period && tstzrange(sl.bs, sl.be)
                       and i.status in ('approved', 'completed')) then 'booked'
        when exists (select 1 from public.reservation_items i
                     where i.facility_id = sl.fid and i.period && tstzrange(sl.bs, sl.be)
                       and i.status = 'pending') then 'held'
        else 'open'
      end as state,
      sl.fsort as fsort
    from slots sl
    union all
    select f.id, f.slug, null::timestamptz, null::timestamptz, 'closed', f.sort
    from public.facilities f
    where f.status <> 'available'
       or not exists (select 1 from public.facility_hours h
                      where h.facility_id = f.id and h.weekday = extract(dow from p_date)::int)
  ) x
  order by x.fsort, x.block_start;
$$;

-- ---------------------------------------------------------------------------
-- decide_reservation (admin)
-- ---------------------------------------------------------------------------
create function public.decide_reservation(
  p_id uuid,
  p_decision public.reservation_status,
  p_note text default null
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_status public.reservation_status;
begin
  if v_uid is null then raise exception 'NOT_SIGNED_IN: sign in first'; end if;
  if not public.is_admin() then raise exception 'NOT_ALLOWED: admin only'; end if;
  if p_decision not in ('approved', 'rejected') then
    raise exception 'BAD_STATE: decision must be approved or rejected';
  end if;

  select r.status into v_status from public.reservations r where r.id = p_id for update;
  if not found then raise exception 'BAD_STATE: reservation not found'; end if;
  if v_status <> 'pending' then raise exception 'BAD_STATE: only pending requests can be decided'; end if;

  update public.reservations
    set status = p_decision, decided_by = v_uid, decided_at = now(), decision_note = p_note
    where id = p_id;
  update public.reservation_items set status = p_decision where reservation_id = p_id;

  if p_decision = 'approved' then
    insert into public.check_in_tokens (reservation_id, token)
    values (p_id, encode(extensions.gen_random_bytes(16), 'hex'));
  end if;

  insert into public.audit_log (actor_id, action, entity, entity_id, details)
  values (v_uid,
          case p_decision when 'approved' then 'reservation.approve' else 'reservation.reject' end,
          'reservation', p_id, jsonb_build_object('note', p_note));
end $$;

-- ---------------------------------------------------------------------------
-- cancel_reservation (owner or admin, before the first block starts)
-- ---------------------------------------------------------------------------
create function public.cancel_reservation(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_owner uuid;
  v_status public.reservation_status;
  v_first timestamptz;
begin
  if v_uid is null then raise exception 'NOT_SIGNED_IN: sign in first'; end if;

  select r.user_id, r.status into v_owner, v_status
  from public.reservations r where r.id = p_id for update;
  if not found or (v_owner <> v_uid and not public.is_admin()) then
    raise exception 'NOT_ALLOWED: not your reservation';
  end if;
  if v_status not in ('pending', 'approved') then
    raise exception 'BAD_STATE: this reservation can no longer be cancelled';
  end if;

  select min(lower(i.period)) into v_first from public.reservation_items i where i.reservation_id = p_id;
  if v_first <= now() then raise exception 'PAST: that time has already started'; end if;

  update public.reservations set status = 'cancelled' where id = p_id;
  update public.reservation_items set status = 'cancelled' where reservation_id = p_id;

  insert into public.audit_log (actor_id, action, entity, entity_id)
  values (v_uid, 'reservation.cancel', 'reservation', p_id);
end $$;

-- ---------------------------------------------------------------------------
-- verify_payment (admin)
-- ---------------------------------------------------------------------------
create function public.verify_payment(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_pay public.payment_status;
begin
  if v_uid is null then raise exception 'NOT_SIGNED_IN: sign in first'; end if;
  if not public.is_admin() then raise exception 'NOT_ALLOWED: admin only'; end if;

  select r.payment_status into v_pay from public.reservations r where r.id = p_id for update;
  if not found or v_pay not in ('unpaid', 'submitted') then
    raise exception 'BAD_STATE: nothing to verify';
  end if;

  update public.reservations set payment_status = 'verified' where id = p_id;
  insert into public.audit_log (actor_id, action, entity, entity_id)
  values (v_uid, 'payment.verify', 'reservation', p_id);
end $$;

-- ---------------------------------------------------------------------------
-- create_block (admin)
-- ---------------------------------------------------------------------------
create function public.create_block(
  p_facility_id uuid,
  p_start timestamptz,
  p_end timestamptz,
  p_reason text
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_codes text;
  v_id uuid;
begin
  if v_uid is null then raise exception 'NOT_SIGNED_IN: sign in first'; end if;
  if not public.is_admin() then raise exception 'NOT_ALLOWED: admin only'; end if;
  if p_start is null or p_end is null or p_start >= p_end then
    raise exception 'BAD_STATE: block needs a start before its end';
  end if;

  select string_agg(distinct r.code, ', ') into v_codes
  from public.reservation_items i
  join public.reservations r on r.id = i.reservation_id
  where i.facility_id = p_facility_id
    and i.status in ('pending', 'approved')
    and i.period && tstzrange(p_start, p_end);
  if v_codes is not null then
    raise exception 'BLOCK_CONFLICT: %', v_codes;
  end if;

  insert into public.facility_blocks (facility_id, period, reason, created_by)
  values (p_facility_id, tstzrange(p_start, p_end), coalesce(p_reason, ''), v_uid)
  returning id into v_id;

  insert into public.audit_log (actor_id, action, entity, entity_id, details)
  values (v_uid, 'block.create', 'facility', p_facility_id, jsonb_build_object('reason', p_reason));
  return v_id;
end $$;

-- ---------------------------------------------------------------------------
-- check_in (admin, on the booking day)
-- ---------------------------------------------------------------------------
create function public.check_in(p_token text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_res uuid;
  v_status public.reservation_status;
  v_date date;
begin
  if v_uid is null then raise exception 'NOT_SIGNED_IN: sign in first'; end if;
  if not public.is_admin() then raise exception 'NOT_ALLOWED: admin only'; end if;

  select r.id, r.status, r.booking_date into v_res, v_status, v_date
  from public.check_in_tokens t
  join public.reservations r on r.id = t.reservation_id
  where t.token = p_token
  for update of r;
  if not found then raise exception 'BAD_STATE: this pass is not valid'; end if;
  if v_status <> 'approved' then raise exception 'BAD_STATE: this reservation is not approved'; end if;
  if v_date <> (now() at time zone 'Asia/Manila')::date then
    raise exception 'BAD_STATE: this pass is not for today';
  end if;

  update public.check_in_tokens set checked_in_at = now(), checked_in_by = v_uid where token = p_token;
  update public.reservations set status = 'completed' where id = v_res;
  update public.reservation_items set status = 'completed' where reservation_id = v_res;

  insert into public.audit_log (actor_id, action, entity, entity_id)
  values (v_uid, 'check_in', 'reservation', v_res);
  return v_res;
end $$;

-- ---------------------------------------------------------------------------
-- Execute permissions: nothing is open to everyone by default.
-- ---------------------------------------------------------------------------
revoke execute on function
  public.create_reservation(date, jsonb, text),
  public.get_availability(date),
  public.decide_reservation(uuid, public.reservation_status, text),
  public.cancel_reservation(uuid),
  public.verify_payment(uuid),
  public.create_block(uuid, timestamptz, timestamptz, text),
  public.check_in(text)
from public, anon, authenticated;

grant execute on function
  public.create_reservation(date, jsonb, text),
  public.decide_reservation(uuid, public.reservation_status, text),
  public.cancel_reservation(uuid),
  public.verify_payment(uuid),
  public.create_block(uuid, timestamptz, timestamptz, text),
  public.check_in(text)
to authenticated;

grant execute on function public.get_availability(date) to anon, authenticated;
