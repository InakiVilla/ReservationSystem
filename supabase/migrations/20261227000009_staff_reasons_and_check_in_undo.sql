-- Second audit: staff say why they cancel, a wrong check-in can be undone, and each court has one name.

-- ---------------------------------------------------------------------------
-- cancel_reservation: when staff cancel someone else's booking, keep who did it and why, so the student can
-- read it. A cancellation by the person themselves keeps no note. Dropped first: a second version with one
-- more argument would leave calls that send only p_id ambiguous.
-- ---------------------------------------------------------------------------
drop function public.cancel_reservation(uuid);
create function public.cancel_reservation(p_id uuid, p_note text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_owner uuid;
  v_status public.reservation_status;
  v_first timestamptz;
  v_note text;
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

  if v_owner <> v_uid then
    v_note := coalesce(nullif(btrim(p_note), ''), 'Cancelled by the facility desk.');
    update public.reservations
      set status = 'cancelled', decided_by = v_uid, decided_at = now(), decision_note = v_note
      where id = p_id;
  else
    update public.reservations set status = 'cancelled', decision_note = null where id = p_id;
  end if;
  update public.reservation_items set status = 'cancelled' where reservation_id = p_id;

  insert into public.audit_log (actor_id, action, entity, entity_id, details)
  values (v_uid, 'reservation.cancel', 'reservation', p_id,
          case when v_note is null then '{}'::jsonb else jsonb_build_object('note', v_note) end);
end $$;

revoke execute on function public.cancel_reservation(uuid, text) from public, anon, authenticated;
grant execute on function public.cancel_reservation(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- undo_check_in (admin): someone scanned the wrong pass. Only on the booking's own day.
-- ---------------------------------------------------------------------------
create function public.undo_check_in(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_status public.reservation_status;
  v_date date;
begin
  if v_uid is null then raise exception 'NOT_SIGNED_IN: sign in first'; end if;
  if not public.is_admin() then raise exception 'NOT_ALLOWED: admin only'; end if;

  select r.status, r.booking_date into v_status, v_date
  from public.reservations r where r.id = p_id for update;
  if not found or v_status <> 'completed' then raise exception 'BAD_STATE: this booking is not checked in'; end if;
  if v_date <> (now() at time zone 'Asia/Manila')::date then
    raise exception 'BAD_STATE: only today''s check-ins can be undone';
  end if;

  update public.check_in_tokens set checked_in_at = null, checked_in_by = null where reservation_id = p_id;
  update public.reservations set status = 'approved' where id = p_id;
  update public.reservation_items set status = 'approved' where reservation_id = p_id;

  insert into public.audit_log (actor_id, action, entity, entity_id)
  values (v_uid, 'check_in.undo', 'reservation', p_id);
end $$;

revoke execute on function public.undo_check_in(uuid) from public, anon, authenticated;
grant execute on function public.undo_check_in(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- The pickleball courts are Court 1, 2 and 3 (SRS). Their location also called them Court A, B and C.
-- ---------------------------------------------------------------------------
update public.facilities set location = 'West Campus' where location ~ '^West Campus · Court [ABC]$';
