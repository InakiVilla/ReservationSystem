begin;
select plan(12);

-- Test Monday: next week's Monday in Manila, always inside the 14-day window.
create temp table tt as
  select (date_trunc('week', (now() at time zone 'Asia/Manila')::date + 7))::date as m;
grant select on tt to public;

create function pg_temp.it(slug text, day int, sh int, eh int) returns jsonb
language sql as $$
  select jsonb_build_object(
    'facility_id', (select id from public.facilities where facilities.slug = it.slug),
    'start', (((select m from tt) + day + make_time(sh, 0, 0)) at time zone 'Asia/Manila'),
    'end',   (((select m from tt) + day + make_time(eh, 0, 0)) at time zone 'Asia/Manila'));
$$;
grant execute on function pg_temp.it(text, int, int, int) to public;

create function pg_temp.book(day int, items jsonb) returns table (id uuid, code text, total_php numeric)
language sql as $$
  select * from public.create_reservation((select m from tt) + day, items);
$$;
grant execute on function pg_temp.book(int, jsonb) to public;

create procedure pg_temp.as_user(uid uuid)
language plpgsql as $$
begin
  reset role;
  set local role authenticated;
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
end $$;
grant execute on procedure pg_temp.as_user(uuid) to public;

-- Waiting blocks are capped at 6 per person.
call pg_temp.as_user('00000000-0000-4000-8000-0000000000a1');
select lives_ok($$select * from pg_temp.book(0, jsonb_build_array(
  pg_temp.it('basketball', 0, 19, 21), pg_temp.it('basketball', 0, 21, 23)))$$, 'request of 2 blocks (2 waiting)');
select lives_ok($$select * from pg_temp.book(0, jsonb_build_array(
  pg_temp.it('pickleball-1', 0, 19, 21), pg_temp.it('pickleball-1', 0, 21, 23)))$$, 'request of 2 more (4 waiting)');
select lives_ok($$select * from pg_temp.book(0, jsonb_build_array(
  pg_temp.it('pickleball-2', 0, 19, 21), pg_temp.it('pickleball-2', 0, 21, 23)))$$, 'request of 2 more (6 waiting)');
select throws_like(
  $$select * from pg_temp.book(0, jsonb_build_array(pg_temp.it('pickleball-3', 0, 19, 21)))$$,
  'TOO_MANY_PENDING%', 'a seventh waiting block is refused');

-- A payment cannot be verified on a cancelled reservation.
select lives_ok(
  $$select public.cancel_reservation((select r.id from public.reservations r
     join public.reservation_items i on i.reservation_id = r.id
     where r.user_id = '00000000-0000-4000-8000-0000000000a1'
       and i.facility_id = (select id from public.facilities where slug = 'basketball') limit 1))$$,
  'student cancels the basketball request (unpaid, 360)');
call pg_temp.as_user('00000000-0000-4000-8000-0000000000a4');
select throws_like(
  $$select public.verify_payment((select id from public.reservations
     where user_id = '00000000-0000-4000-8000-0000000000a1' and status = 'cancelled'))$$,
  'BAD_STATE%', 'verify_payment refuses a cancelled reservation');

-- Codes keep working once the sequence passes 999.
reset role;
do $$ begin perform setval('public.reservation_code_seq', 1000); end $$;
call pg_temp.as_user('00000000-0000-4000-8000-0000000000a2');
select * from pg_temp.book(1, jsonb_build_array(pg_temp.it('pickleball-1', 1, 19, 21)));
select * from pg_temp.book(1, jsonb_build_array(pg_temp.it('pickleball-2', 1, 19, 21)));
select is((select count(*)::int from public.reservations
           where user_id = '00000000-0000-4000-8000-0000000000a2' and code ~ '^USP-\d{4}-\d{4}$'),
  2, 'two bookings past 999 get 4-digit, different codes');

-- Several blocks are saved all together or not at all.
select lives_ok($$select * from pg_temp.book(0, jsonb_build_array(pg_temp.it('volleyball', 0, 21, 23)))$$,
  'student holds volleyball 21-23');
call pg_temp.as_user('00000000-0000-4000-8000-0000000000a4');
select throws_like(
  $$select public.create_blocks((select id from public.facilities where slug = 'volleyball'),
      jsonb_build_array(
        jsonb_build_object('start', ((select m from tt) + time '19:00') at time zone 'Asia/Manila',
                           'end',   ((select m from tt) + time '21:00') at time zone 'Asia/Manila'),
        jsonb_build_object('start', ((select m from tt) + time '21:00') at time zone 'Asia/Manila',
                           'end',   ((select m from tt) + time '23:00') at time zone 'Asia/Manila')),
      'repairs')$$,
  'BLOCK_CONFLICT%', 'a conflicting range fails the whole call');
select is((select count(*)::int from public.facility_blocks
           where facility_id = (select id from public.facilities where slug = 'volleyball')),
  0, 'the good range was not saved either');
select lives_ok(
  $$select public.create_blocks((select id from public.facilities where slug = 'pickleball-3'),
      jsonb_build_array(jsonb_build_object(
        'start', ((select m from tt) + time '19:00') at time zone 'Asia/Manila',
        'end',   ((select m from tt) + time '21:00') at time zone 'Asia/Manila')),
      'resurfacing')$$,
  'admin saves a clean range');
select is((select count(*)::int from public.facility_blocks
           where facility_id = (select id from public.facilities where slug = 'pickleball-3')),
  1, 'the clean range is saved');

select * from finish();
rollback;
