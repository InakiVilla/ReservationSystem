begin;
select plan(4);

-- Next week's Monday in Manila, always inside the 14-day window.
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

call pg_temp.as_user('00000000-0000-4000-8000-0000000000a1');
create temp table ids as
  select (select id from public.create_reservation((select m from tt), jsonb_build_array(pg_temp.it('volleyball', 19, 21)))) as r;
grant select on ids to public;

call pg_temp.as_user('00000000-0000-4000-8000-0000000000a4');
select lives_ok($$select public.decide_reservation((select r from ids), 'approved')$$, 'admin approves the booking');

-- Check-in works only on the booking day, so make today the day. The block itself is still ahead: an early arrival.
reset role;
update public.reservations set booking_date = (now() at time zone 'Asia/Manila')::date where id = (select r from ids);
call pg_temp.as_user('00000000-0000-4000-8000-0000000000a4');
select lives_ok(
  $$select public.check_in((select token from public.check_in_tokens where reservation_id = (select r from ids)))$$,
  'staff check them in before the block starts');

call pg_temp.as_user('00000000-0000-4000-8000-0000000000a2');
select throws_like(
  $$select public.create_reservation((select m from tt), jsonb_build_array(pg_temp.it('volleyball', 19, 21)))$$,
  '%no_overlap%', 'a checked-in block cannot be booked by someone else');
select lives_ok(
  $$select public.create_reservation((select m from tt), jsonb_build_array(pg_temp.it('volleyball', 21, 23)))$$,
  'the next block is still free');

select * from finish();
rollback;
