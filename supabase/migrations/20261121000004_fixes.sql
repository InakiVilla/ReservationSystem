-- Audit fixes: pending cap, booking codes that never collide, verify_payment on dead reservations,
-- and several blocks saved all-or-nothing. Functions are replaced, not edited in older migrations.

-- ---------------------------------------------------------------------------
-- create_reservation: same as before, plus a cap on waiting requests and no "% 1000" in the code
-- ---------------------------------------------------------------------------
create or replace function public.create_reservation(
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
  v_seq bigint;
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

  -- Waiting requests hold their slots, so one person may not hold too many at once.
  if v_role <> 'admin' and (
    select count(*) from public.reservations res where res.user_id = v_uid and res.status = 'pending'
  ) >= 3 then
    raise exception 'TOO_MANY_PENDING: wait for a decision first';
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
  -- The number only grows, so two codes can never match. lpad would cut 1001 to 100, so pad only below 1000.
  v_seq := nextval('public.reservation_code_seq');
  v_code := 'USP-' || to_char(p_booking_date, 'MMDD') || '-'
    || case when v_seq < 1000 then lpad(v_seq::text, 3, '0') else v_seq::text end;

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
-- verify_payment: only for reservations that still count
-- ---------------------------------------------------------------------------
create or replace function public.verify_payment(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_pay public.payment_status;
  v_status public.reservation_status;
begin
  if v_uid is null then raise exception 'NOT_SIGNED_IN: sign in first'; end if;
  if not public.is_admin() then raise exception 'NOT_ALLOWED: admin only'; end if;

  select r.payment_status, r.status into v_pay, v_status
  from public.reservations r where r.id = p_id for update;
  if not found or v_pay not in ('unpaid', 'submitted') or v_status in ('rejected', 'cancelled') then
    raise exception 'BAD_STATE: nothing to verify';
  end if;

  update public.reservations set payment_status = 'verified' where id = p_id;
  insert into public.audit_log (actor_id, action, entity, entity_id)
  values (v_uid, 'payment.verify', 'reservation', p_id);
end $$;

-- ---------------------------------------------------------------------------
-- create_blocks (admin): several ranges, all saved or none. One function call is one transaction,
-- so a conflict in a later range undoes the earlier ones. create_block still does every check.
-- ---------------------------------------------------------------------------
create function public.create_blocks(p_facility_id uuid, p_ranges jsonb, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_range jsonb;
begin
  for v_range in select e from jsonb_array_elements(p_ranges) as e loop
    perform public.create_block(
      p_facility_id, (v_range ->> 'start')::timestamptz, (v_range ->> 'end')::timestamptz, p_reason);
  end loop;
end $$;

revoke execute on function public.create_blocks(uuid, jsonb, text) from public, anon, authenticated;
grant execute on function public.create_blocks(uuid, jsonb, text) to authenticated;
