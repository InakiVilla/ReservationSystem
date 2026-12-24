-- Fixes from docs/site-audit-2026-12-08.md: stale requests stop holding slots (H1), no approving a
-- booking that has already started (M3), admins can remove a maintenance block (M2), and stored text
-- has a length limit the browser cannot skip (M6).

-- ---------------------------------------------------------------------------
-- expire_pending: a waiting request holds its slots, so it may not wait for ever. Cancels requests
-- whose first block has started, and requests nobody decided within 48 hours.
-- ---------------------------------------------------------------------------
create function public.expire_pending() returns int
language plpgsql security definer set search_path = '' as $$
declare
  v_ids uuid[];
begin
  select coalesce(array_agg(r.id), '{}') into v_ids
  from public.reservations r
  where r.status = 'pending'
    and (r.created_at < now() - interval '48 hours'
         or (select min(lower(i.period)) from public.reservation_items i where i.reservation_id = r.id) <= now());

  if cardinality(v_ids) = 0 then return 0; end if;

  update public.reservations
    set status = 'cancelled', decided_at = now(),
        decision_note = 'Expired: staff did not decide before the time or within 48 hours.'
    where id = any (v_ids);
  update public.reservation_items set status = 'cancelled' where reservation_id = any (v_ids);

  insert into public.audit_log (actor_id, action, entity, entity_id)
  select null, 'reservation.expire', 'reservation', unnest(v_ids);
  return cardinality(v_ids);
end $$;

-- Only the scheduler (database owner) runs it.
revoke execute on function public.expire_pending() from public, anon, authenticated;

-- Every 15 minutes where pg_cron exists (hosted Supabase). Local test databases skip this.
do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    execute $cron$ select cron.schedule('expire-pending', '*/15 * * * *', 'select public.expire_pending()') $cron$;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- decide_reservation: same as before, but an approval needs a booking that has not started yet
-- ---------------------------------------------------------------------------
create or replace function public.decide_reservation(
  p_id uuid,
  p_decision public.reservation_status,
  p_note text default null
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_status public.reservation_status;
  v_first timestamptz;
begin
  if v_uid is null then raise exception 'NOT_SIGNED_IN: sign in first'; end if;
  if not public.is_admin() then raise exception 'NOT_ALLOWED: admin only'; end if;
  if p_decision not in ('approved', 'rejected') then
    raise exception 'BAD_STATE: decision must be approved or rejected';
  end if;

  select r.status into v_status from public.reservations r where r.id = p_id for update;
  if not found then raise exception 'BAD_STATE: reservation not found'; end if;
  if v_status <> 'pending' then raise exception 'BAD_STATE: only pending requests can be decided'; end if;

  if p_decision = 'approved' then
    select min(lower(i.period)) into v_first from public.reservation_items i where i.reservation_id = p_id;
    if v_first <= now() then raise exception 'PAST: that booking has already started'; end if;
  end if;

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
-- delete_block (admin): undo a maintenance block
-- ---------------------------------------------------------------------------
create function public.delete_block(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_facility uuid;
  v_reason text;
begin
  if v_uid is null then raise exception 'NOT_SIGNED_IN: sign in first'; end if;
  if not public.is_admin() then raise exception 'NOT_ALLOWED: admin only'; end if;

  delete from public.facility_blocks b where b.id = p_id returning b.facility_id, b.reason into v_facility, v_reason;
  if not found then raise exception 'BAD_STATE: that block is already gone'; end if;

  insert into public.audit_log (actor_id, action, entity, entity_id, details)
  values (v_uid, 'block.delete', 'facility', v_facility, jsonb_build_object('reason', v_reason));
end $$;

revoke execute on function public.delete_block(uuid) from public, anon, authenticated;
grant execute on function public.delete_block(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Length limits. "not valid" checks new and changed rows without failing on old ones.
-- Every name ends in _length so the app can tell these apart from the time-range checks.
-- ---------------------------------------------------------------------------
alter table public.reservations
  add constraint reservations_payment_ref_length check (char_length(payment_ref) <= 80) not valid,
  add constraint reservations_decision_note_length check (char_length(decision_note) <= 500) not valid;
alter table public.facility_blocks
  add constraint facility_blocks_reason_length check (char_length(reason) <= 120) not valid;
alter table public.profiles
  add constraint profiles_full_name_length check (char_length(full_name) <= 100) not valid;
