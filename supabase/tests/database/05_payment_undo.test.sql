begin;
select plan(7);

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

-- Student books one unpaid (pay at desk) and one with a GCash reference.
call pg_temp.as_user('00000000-0000-4000-8000-0000000000a1');
create temp table ids as
  select (select id from public.create_reservation((select m from tt), jsonb_build_array(pg_temp.it('basketball', 19, 21)))) as cash,
         (select id from public.create_reservation((select m from tt), jsonb_build_array(pg_temp.it('basketball', 21, 23)), 'GC-1')) as gcash;
grant select on ids to public;

select throws_like($$select public.unverify_payment((select cash from ids))$$,
  'NOT_ALLOWED%', 'a student cannot undo a payment');

call pg_temp.as_user('00000000-0000-4000-8000-0000000000a4');
select throws_like($$select public.unverify_payment((select cash from ids))$$,
  'BAD_STATE%', 'nothing to undo before it is verified');

select lives_ok($$select public.verify_payment((select cash from ids))$$, 'admin verifies the desk payment');
select lives_ok($$select public.unverify_payment((select cash from ids))$$, 'admin undoes it');
select is((select payment_status::text from public.reservations where id = (select cash from ids)),
  'unpaid', 'no reference: back to unpaid');

select lives_ok($$select public.verify_payment((select gcash from ids)); select public.unverify_payment((select gcash from ids))$$,
  'verify then undo the GCash payment');
select is((select payment_status::text from public.reservations where id = (select gcash from ids)),
  'submitted', 'with a reference: back to submitted');

select * from finish();
rollback;
