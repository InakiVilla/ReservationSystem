begin;
select plan(15);

select has_table('public', t, t || ' exists')
from unnest(array['profiles','facilities','facility_hours','facility_blocks',
                  'reservations','reservation_items','check_in_tokens','audit_log']) as t;

-- Fixtures written as the table owner.
insert into public.reservations (code, user_id, booking_date)
values ('T-A', '00000000-0000-4000-8000-0000000000a1', current_date),
       ('T-B', '00000000-0000-4000-8000-0000000000a2', current_date);
insert into public.audit_log (action, entity) values ('test', 'test');

-- Anonymous visitor.
set local role anon;
select is((select count(*)::int from public.facilities), 6, 'anon can read the 6 facilities');

-- Student A.
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-0000000000a1","role":"authenticated"}';
select is((select count(*)::int from public.reservations), 1, 'student A sees only their own reservation');
select throws_ok(
  $$update public.profiles set role = 'admin' where id = '00000000-0000-4000-8000-0000000000a1'$$,
  '42501', null, 'student cannot promote themselves');
select is((select count(*)::int from public.audit_log), 0, 'student cannot read the audit log');
select throws_ok(
  $$insert into public.reservations (code, user_id, booking_date)
    values ('T-X', '00000000-0000-4000-8000-0000000000a1', current_date)$$,
  '42501', null, 'student cannot insert reservations directly');

-- Admin.
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-0000000000a4","role":"authenticated"}';
select is((select count(*)::int from public.reservations), 2, 'admin sees every reservation');

-- Profile trigger.
reset role;
insert into auth.users (id, aud, role, email, raw_user_meta_data)
values ('00000000-0000-4000-8000-0000000000b1', 'authenticated', 'authenticated',
        'trigger@usp.test', '{"full_name":"Trigger Test"}');
select is((select role::text from public.profiles where id = '00000000-0000-4000-8000-0000000000b1'),
          'student', 'new user gets a student profile');

select * from finish();
rollback;
