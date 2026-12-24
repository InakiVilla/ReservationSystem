begin;
select plan(11);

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

-- Student sends three requests: one stays fresh, one goes stale, one gets moved into the past.
call pg_temp.as_user('00000000-0000-4000-8000-0000000000a1');
create temp table ids as
  select (select id from public.create_reservation((select m from tt), jsonb_build_array(pg_temp.it('basketball', 19, 21)))) as fresh,
         (select id from public.create_reservation((select m from tt), jsonb_build_array(pg_temp.it('volleyball', 19, 21)))) as stale,
         (select id from public.create_reservation((select m from tt), jsonb_build_array(pg_temp.it('pickleball-1', 19, 21)))) as started;
grant select on ids to public;

select throws_like($$select public.expire_pending()$$, '%permission denied%', 'users cannot run the expiry');

reset role;
update public.reservations set created_at = now() - interval '3 days' where id = (select stale from ids);
update public.reservation_items
  set period = tstzrange(now() - interval '1 hour', now() + interval '1 hour')
  where reservation_id = (select started from ids);

-- M3: an admin cannot approve a booking that has already started.
call pg_temp.as_user('00000000-0000-4000-8000-0000000000a4');
select throws_like($$select public.decide_reservation((select started from ids), 'approved')$$,
  'PAST%', 'no approving a started booking');

reset role;
select is(public.expire_pending(), 2, 'expiry cancels the stale and the started request');
select is((select status::text from public.reservations where id = (select stale from ids)), 'cancelled', 'stale request cancelled');
select is((select status::text from public.reservation_items where reservation_id = (select stale from ids)), 'cancelled', 'its slot is freed');
select is((select status::text from public.reservations where id = (select fresh from ids)), 'pending', 'fresh request untouched');
select is((select count(*)::int from public.audit_log where action = 'reservation.expire'), 2, 'each expiry is audited');

-- M2: admins remove a block; students cannot.
call pg_temp.as_user('00000000-0000-4000-8000-0000000000a4');
create temp table blk as
  select public.create_block((select id from public.facilities where slug = 'pickleball-2'),
    ((select m from tt) + time '19:00') at time zone 'Asia/Manila',
    ((select m from tt) + time '21:00') at time zone 'Asia/Manila', 'Resurfacing') as id;
grant select on blk to public;

call pg_temp.as_user('00000000-0000-4000-8000-0000000000a1');
select throws_like($$select public.delete_block((select id from blk))$$, 'NOT_ALLOWED%', 'a student cannot remove a block');

call pg_temp.as_user('00000000-0000-4000-8000-0000000000a4');
select lives_ok($$select public.delete_block((select id from blk))$$, 'admin removes the block');
select is((select count(*)::int from public.facility_blocks where id = (select id from blk)), 0, 'the block is gone');

-- M6: text over the limit is refused by the database, not just the form.
call pg_temp.as_user('00000000-0000-4000-8000-0000000000a2');
select throws_like(
  $$select public.create_reservation((select m from tt), jsonb_build_array(pg_temp.it('volleyball', 21, 23)), repeat('9', 81))$$,
  '%payment_ref_length%', 'an 81-character GCash reference is refused');

select * from finish();
rollback;
