-- unverify_payment (admin): undo a mistaken verify. Goes back to "submitted" when the user gave a
-- GCash reference, otherwise to "unpaid" (pay at the desk).
create function public.unverify_payment(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_pay public.payment_status;
  v_ref text;
begin
  if v_uid is null then raise exception 'NOT_SIGNED_IN: sign in first'; end if;
  if not public.is_admin() then raise exception 'NOT_ALLOWED: admin only'; end if;

  select r.payment_status, r.payment_ref into v_pay, v_ref
  from public.reservations r where r.id = p_id for update;
  if not found or v_pay <> 'verified' then
    raise exception 'BAD_STATE: payment is not verified';
  end if;

  update public.reservations
    set payment_status = case when v_ref is null then 'unpaid' else 'submitted' end::public.payment_status
    where id = p_id;
  insert into public.audit_log (actor_id, action, entity, entity_id)
  values (v_uid, 'payment.unverify', 'reservation', p_id);
end $$;

revoke execute on function public.unverify_payment(uuid) from public, anon, authenticated;
grant execute on function public.unverify_payment(uuid) to authenticated;

-- Live updates: Realtime sends reservation changes to subscribers, filtered by the same RLS
-- (a user sees their own rows, an admin sees all). The publication exists only on Supabase.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.reservations;
  end if;
end $$;
