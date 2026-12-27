begin;
select plan(17);

create temp table tt as
  select (date_trunc('week', (now() at time zone 'Asia/Manila')::date + 7))::date as m;
grant select on tt to public;

create function pg_temp.it(slug text, sh int, eh int) returns jsonb
language sql as $$
  select jsonb_build_object(
    'facility_id', (select id from public.facilities where facilities.slug = it.slug),
    'start', (((select m from tt) + make_time(sh, 0, 0)) at time zone 'Asia/Manila'),
    'end',   (((select m from tt) + make_time(eh, 0, 0)) at time zone 'Asia/Manila'));
$$;
grant execute on function pg_temp.it(text, int, int) to public;

create procedure pg_temp.as_user(uid uuid)
language plpgsql as $$
begin
  reset role;
  set local role authenticated;
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
end $$;
grant execute on procedure pg_temp.as_user(uuid) to public;

-- Four bookings by one student: a = staff cancel with a reason, b = without one, c = own cancel, d = check-in.
call pg_temp.as_user('00000000-0000-4000-8000-0000000000a1');
create temp table ids as select
  (select id from public.create_reservation((select m from tt), jsonb_build_array(pg_temp.it('volleyball', 19, 21)))) as a,
  (select id from public.create_reservation((select m from tt), jsonb_build_array(pg_temp.it('volleyball', 21, 23)))) as b,
  (select id from public.create_reservation((select m from tt), jsonb_build_array(pg_temp.it('basketball', 19, 21)))) as c,
  (select id from public.create_reservation((select m from tt), jsonb_build_array(pg_temp.it('basketball', 21, 23)))) as d;
grant select on ids to public;

-- cancel_reservation: staff leave a reason the student can read
select lives_ok($$select public.cancel_reservation((select c from ids), 'I am staff, honest')$$, 'a student cancels their own request');
select is((select decision_note from public.reservations where id = (select c from ids)), null, 'and cannot write a staff note on it');
select throws_like($$select public.undo_check_in((select d from ids))$$, 'NOT_ALLOWED%', 'a student cannot undo a check-in');

call pg_temp.as_user('00000000-0000-4000-8000-0000000000a2');
select throws_like($$select public.cancel_reservation((select a from ids), 'mine now')$$, 'NOT_ALLOWED%', 'another student still cannot cancel it');

call pg_temp.as_user('00000000-0000-4000-8000-0000000000a4');
select lives_ok($$select public.cancel_reservation((select a from ids), '  Court flooded  ')$$, 'staff cancel with a reason');
select is((select decision_note from public.reservations where id = (select a from ids)), 'Court flooded', 'the reason is kept for the student');
select is((select decided_by from public.reservations where id = (select a from ids)), '00000000-0000-4000-8000-0000000000a4'::uuid, 'and who decided');
select lives_ok($$select public.cancel_reservation((select b from ids))$$, 'the old one-argument call still works');
select is((select decision_note from public.reservations where id = (select b from ids)), 'Cancelled by the facility desk.', 'a staff cancel always says staff did it');

-- undo_check_in: only today, only a checked-in booking, and the pass works again afterwards
select lives_ok($$select public.decide_reservation((select d from ids), 'approved')$$, 'staff approve the last one');
select throws_like($$select public.undo_check_in((select d from ids))$$, 'BAD_STATE%', 'nothing to undo before a check-in');
reset role;
update public.reservations set booking_date = (now() at time zone 'Asia/Manila')::date where id = (select d from ids);
call pg_temp.as_user('00000000-0000-4000-8000-0000000000a4');
select lives_ok(
  $$select public.check_in((select token from public.check_in_tokens where reservation_id = (select d from ids)));
    select public.undo_check_in((select d from ids))$$, 'staff undo a wrong check-in');
select is((select status::text from public.reservations where id = (select d from ids)), 'approved', 'the booking is approved again');
select is((select checked_in_at from public.check_in_tokens where reservation_id = (select d from ids)), null, 'and the pass reads as unused');
select lives_ok(
  $$select public.check_in((select token from public.check_in_tokens where reservation_id = (select d from ids)))$$, 'so it can be checked in again');
reset role;
update public.reservations set booking_date = booking_date - 1 where id = (select d from ids);
call pg_temp.as_user('00000000-0000-4000-8000-0000000000a4');
select throws_like($$select public.undo_check_in((select d from ids))$$, 'BAD_STATE%', 'yesterday''s check-ins stay as they are');

-- one name per court everywhere: "Pickleball Court 1", never also "Court A"
select is((select count(*)::int from public.facilities where location like '%Court A%' or location like '%Court B%' or location like '%Court C%'), 0,
  'no location carries a second court name');

select * from finish();
rollback;
