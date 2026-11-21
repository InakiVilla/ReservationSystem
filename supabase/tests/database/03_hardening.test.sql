begin;
select plan(6);

create temp table tt as
  select (date_trunc('week', (now() at time zone 'Asia/Manila')::date + 7))::date as m,
         (select id from public.facilities where slug = 'basketball') as fid;
grant select on tt to public;

-- A request with no start or no end must not become an open-ended range that holds a court for ever.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000a1","role":"authenticated"}', true);

select throws_ok(
  $$select * from public.create_reservation((select m from tt), jsonb_build_array(jsonb_build_object(
      'facility_id', (select fid from tt),
      'start', ((select m from tt) + time '19:00') at time zone 'Asia/Manila')))$$,
  '23514', null, 'item with no end is rejected');
select throws_ok(
  $$select * from public.create_reservation((select m from tt), jsonb_build_array(jsonb_build_object(
      'facility_id', (select fid from tt),
      'end', ((select m from tt) + time '21:00') at time zone 'Asia/Manila')))$$,
  '23514', null, 'item with no start is rejected');
select is(
  (select count(*)::int from public.get_availability((select m from tt)) where slug = 'basketball' and state = 'open'),
  2, 'basketball is still fully open');

-- The sign-up domain rule lives in the database, so calling GoTrue directly cannot bypass it.
reset role;
insert into public.app_settings values ('allowed_email_domain', 'usp.edu.ph');
select throws_like(
  $$insert into auth.users (id, aud, role, email) values ('00000000-0000-4000-8000-0000000000c1', 'authenticated', 'authenticated', 'someone@gmail.com')$$,
  'EMAIL_DOMAIN%', 'a gmail address cannot sign up when a domain is set');
select lives_ok(
  $$insert into auth.users (id, aud, role, email) values ('00000000-0000-4000-8000-0000000000c2', 'authenticated', 'authenticated', 'Person@USP.edu.ph')$$,
  'a school address can, in any letter case');
delete from public.app_settings;
select lives_ok(
  $$insert into auth.users (id, aud, role, email) values ('00000000-0000-4000-8000-0000000000c3', 'authenticated', 'authenticated', 'anyone@gmail.com')$$,
  'with no domain set, anyone can');

select * from finish();
rollback;
