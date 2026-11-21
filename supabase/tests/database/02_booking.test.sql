begin;
select plan(33);

-- Test Monday: next week's Monday in Manila, always inside the 14-day window.
create temp table tt as
  select (date_trunc('week', (now() at time zone 'Asia/Manila')::date + 7))::date as m;
grant select on tt to public;

-- Build one booking item on (test Monday + day) from hour sh to hour eh, Manila time.
create function pg_temp.it(slug text, day int, sh int, eh int) returns jsonb
language sql as $$
  select jsonb_build_object(
    'facility_id', (select id from public.facilities where facilities.slug = it.slug),
    'start', (((select m from tt) + day + make_time(sh, 0, 0)) at time zone 'Asia/Manila'),
    'end',   (((select m from tt) + day + make_time(eh, 0, 0)) at time zone 'Asia/Manila'));
$$;
grant execute on function pg_temp.it(text, int, int, int) to public;

-- Book items for (test Monday + day).
create function pg_temp.book(day int, items jsonb) returns table (id uuid, code text, total_php numeric)
language sql as $$
  select * from public.create_reservation((select m from tt) + day, items);
$$;
grant execute on function pg_temp.book(int, jsonb) to public;

-- Switch the session to a signed-in user (or back to the table owner).
create procedure pg_temp.as_user(uid uuid)
language plpgsql as $$
begin
  reset role;
  set local role authenticated;
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
end $$;
grant execute on procedure pg_temp.as_user(uuid) to public;

-- Student A books basketball 19-21.
call pg_temp.as_user('00000000-0000-4000-8000-0000000000a1');
select matches((select code from pg_temp.book(0, jsonb_build_array(pg_temp.it('basketball', 0, 19, 21)))),
  '^USP-\d{4}-\d{3}$', 'code looks like USP-MMDD-NNN');
select is((select total_php from public.reservations where user_id = '00000000-0000-4000-8000-0000000000a1'),
  180.00, 'basketball block costs 180 for a student');
select is((select i.status::text from public.reservation_items i
           join public.reservations r on r.id = i.reservation_id
           where r.user_id = '00000000-0000-4000-8000-0000000000a1'),
  'pending', 'new item is pending');

-- Student B.
call pg_temp.as_user('00000000-0000-4000-8000-0000000000a2');
select throws_ok(
  $$select * from pg_temp.book(0, jsonb_build_array(pg_temp.it('basketball', 0, 19, 21)))$$,
  '23P01', null, 'same block twice is an overlap');
select lives_ok(
  $$select * from pg_temp.book(0, jsonb_build_array(pg_temp.it('pickleball-2', 0, 19, 21)))$$,
  'another pickleball court is free');
select is((select total_php::text || ':' || payment_status::text from public.reservations
           where user_id = '00000000-0000-4000-8000-0000000000a2'),
  '0.00:not_required', 'free court needs no payment');
select lives_ok(
  $$select * from pg_temp.book(0, jsonb_build_array(pg_temp.it('pickleball-1', 0, 19, 21)))$$,
  'a third court is free too');
select throws_like(
  $$select * from pg_temp.book(0, jsonb_build_array(pg_temp.it('football', 0, 19, 21)))$$,
  'FACILITY_UNAVAILABLE%', 'football cannot be booked');
select throws_like(
  $$select * from pg_temp.book(0, jsonb_build_array(pg_temp.it('basketball', 0, 17, 19)))$$,
  'OUTSIDE_HOURS%', 'weekday before 7 PM is closed');
select throws_like(
  $$select * from pg_temp.book(20, jsonb_build_array(pg_temp.it('basketball', 20, 19, 21)))$$,
  'OUT_OF_WINDOW%', 'more than 14 days ahead is rejected');
select throws_like(
  $$select * from pg_temp.book(0, jsonb_build_array(
      pg_temp.it('basketball', 0, 19, 21), pg_temp.it('basketball', 0, 21, 23), pg_temp.it('basketball', 0, 19, 21)))$$,
  'LIMIT_EXCEEDED%', 'three blocks on one court is over the limit');

-- Staff gets 20% off.
call pg_temp.as_user('00000000-0000-4000-8000-0000000000a3');
select lives_ok(
  $$select * from pg_temp.book(0, jsonb_build_array(pg_temp.it('volleyball', 0, 21, 23)))$$,
  'staff books volleyball 21-23');
select is((select total_php from public.reservations where user_id = '00000000-0000-4000-8000-0000000000a3'),
  120.00, 'staff pays 120 for volleyball');

-- Admin rejects A, which frees the basketball block for B.
call pg_temp.as_user('00000000-0000-4000-8000-0000000000a4');
select lives_ok(
  $$select public.decide_reservation(
      (select id from public.reservations where user_id = '00000000-0000-4000-8000-0000000000a1'), 'rejected', 'test')$$,
  'admin rejects A');
call pg_temp.as_user('00000000-0000-4000-8000-0000000000a2');
select lives_ok(
  $$select * from pg_temp.book(0, jsonb_build_array(pg_temp.it('basketball', 0, 19, 21)))$$,
  'B can now take the rejected block');
select throws_like(
  $$select public.decide_reservation(
      (select id from public.reservations where user_id = '00000000-0000-4000-8000-0000000000a2' limit 1), 'approved')$$,
  'NOT_ALLOWED%', 'a student cannot decide');

-- Blocks.
call pg_temp.as_user('00000000-0000-4000-8000-0000000000a4');
select throws_like(
  $$select public.create_block((select id from public.facilities where slug = 'volleyball'),
      ((select m from tt) + time '21:00') at time zone 'Asia/Manila',
      ((select m from tt) + time '23:00') at time zone 'Asia/Manila', 'repairs')$$,
  'BLOCK_CONFLICT%', 'cannot block over an active booking');
select lives_ok(
  $$select public.create_block((select id from public.facilities where slug = 'pickleball-3'),
      ((select m from tt) + time '19:00') at time zone 'Asia/Manila',
      ((select m from tt) + time '23:00') at time zone 'Asia/Manila', 'resurfacing')$$,
  'admin blocks pickleball-3');
-- Student A (rejected earlier, nothing waiting) tries it: B already has 3 waiting requests.
call pg_temp.as_user('00000000-0000-4000-8000-0000000000a1');
select throws_like(
  $$select * from pg_temp.book(0, jsonb_build_array(pg_temp.it('pickleball-3', 0, 19, 21)))$$,
  'BLOCKED%', 'blocked court cannot be booked');

-- Availability.
select is((select state from public.get_availability((select m from tt))
           where slug = 'basketball' and block_start = ((select m from tt) + time '19:00') at time zone 'Asia/Manila'),
  'held', 'basketball 19:00 is held');
select is((select count(*)::int from public.get_availability((select m from tt))
           where slug = 'pickleball-3' and state = 'blocked'),
  2, 'both pickleball-3 blocks are blocked');
select is((select state from public.get_availability((select m from tt)) where slug = 'football'),
  'closed', 'football is closed');
select ok(not exists (
  select 1 from pg_proc p, unnest(p.proargnames) as a
  where p.proname = 'get_availability' and p.pronamespace = 'public'::regnamespace and a = 'user_id'),
  'availability never exposes a user');

-- Approval creates the check-in token.
call pg_temp.as_user('00000000-0000-4000-8000-0000000000a4');
select lives_ok(
  $$select public.decide_reservation(
      (select r.id from public.reservations r join public.reservation_items i on i.reservation_id = r.id
       where r.user_id = '00000000-0000-4000-8000-0000000000a2'
         and i.facility_id = (select id from public.facilities where slug = 'basketball')), 'approved')$$,
  'admin approves B basketball');
select is((select count(*)::int from public.check_in_tokens), 1, 'approval created a check-in token');
select throws_like(
  $$select public.check_in((select token from public.check_in_tokens limit 1))$$,
  'BAD_STATE%', 'check-in only works on the booking day');

-- Cancel rules.
call pg_temp.as_user('00000000-0000-4000-8000-0000000000a1');
select throws_like(
  $$select public.cancel_reservation((select id from public.reservations where user_id = '00000000-0000-4000-8000-0000000000a2' limit 1))$$,
  'NOT_ALLOWED%', 'a stranger cannot cancel');
call pg_temp.as_user('00000000-0000-4000-8000-0000000000a2');
select lives_ok(
  $$select public.cancel_reservation((select r.id from public.reservations r join public.reservation_items i on i.reservation_id = r.id
     where r.user_id = '00000000-0000-4000-8000-0000000000a2'
       and i.facility_id = (select id from public.facilities where slug = 'pickleball-1')))$$,
  'owner cancels their own pending request');
select is((select count(*)::int from public.reservations
           where user_id = '00000000-0000-4000-8000-0000000000a2' and status = 'cancelled'),
  1, 'the cancelled request shows as cancelled');

-- Payment.
call pg_temp.as_user('00000000-0000-4000-8000-0000000000a4');
select lives_ok(
  $$select public.verify_payment((select id from public.reservations where user_id = '00000000-0000-4000-8000-0000000000a3'))$$,
  'admin verifies a payment');
select is((select payment_status::text from public.reservations where user_id = '00000000-0000-4000-8000-0000000000a3'),
  'verified', 'payment shows verified');

-- Anonymous visitors.
reset role;
set local role anon;
select lives_ok($$select * from public.get_availability((select m from tt))$$, 'anon can read availability');
select throws_ok(
  $$select * from public.create_reservation((select m from tt), '[]'::jsonb)$$,
  '42501', null, 'anon cannot create a reservation');

reset role;
select * from finish();
rollback;
