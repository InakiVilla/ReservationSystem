-- Facilities (spec 5.2)
insert into public.facilities (slug, name, type, location, description, capacity, rate_php, status, sort) values
  ('basketball',   'Basketball Court',   'basketball', 'Athletics Center · Level 1', 'Full indoor court.',        10, 180, 'available',   1),
  ('volleyball',   'Volleyball Court',   'volleyball', 'Athletics Center · Level 2', 'Indoor court with net.',    12, 150, 'available',   2),
  ('pickleball-1', 'Pickleball Court 1', 'pickleball', 'West Campus · Court A',      'Outdoor court, lit at night.', 4, 0, 'available',   3),
  ('pickleball-2', 'Pickleball Court 2', 'pickleball', 'West Campus · Court B',      'Outdoor court, lit at night.', 4, 0, 'available',   4),
  ('pickleball-3', 'Pickleball Court 3', 'pickleball', 'West Campus · Court C',      'Outdoor court, lit at night.', 4, 0, 'available',   5),
  ('football',     'Football Field',     'football',   'South Field Complex',        'Schedule pending.',          22, null, 'unavailable', 6)
on conflict (slug) do nothing;

-- Hours (spec 5.3): Mon-Fri 19:00-23:00, Sat-Sun 09:00-23:00, football none.
insert into public.facility_hours (facility_id, weekday, opens, closes)
select f.id, d.weekday,
       case when d.weekday in (0, 6) then time '09:00' else time '19:00' end,
       time '23:00'
from public.facilities f
cross join generate_series(0, 6) as d(weekday)
where f.slug <> 'football'
on conflict (facility_id, weekday) do nothing;

-- Local test users (development only). Password for all: password123
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change, email_change_token_new, email_change_token_current
)
select '00000000-0000-0000-0000-000000000000', u.id::uuid, 'authenticated', 'authenticated', u.email,
       extensions.crypt('password123', extensions.gen_salt('bf')), now(),
       '{"provider":"email","providers":["email"]}'::jsonb,
       jsonb_build_object('full_name', u.full_name), now(), now(), '', '', '', '', ''
from (values
  ('00000000-0000-4000-8000-0000000000a1', 'student@usp.test',  'Alex Santos'),
  ('00000000-0000-4000-8000-0000000000a2', 'student2@usp.test', 'Jamie Reyes'),
  ('00000000-0000-4000-8000-0000000000a3', 'staff@usp.test',    'Sam Staff'),
  ('00000000-0000-4000-8000-0000000000a4', 'admin@usp.test',    'Facility Admin')
) as u(id, email, full_name)
on conflict (id) do nothing;

insert into auth.identities (id, user_id, provider_id, identity_data, provider, created_at, updated_at, last_sign_in_at)
select gen_random_uuid(), au.id, au.id::text,
       jsonb_build_object('sub', au.id::text, 'email', au.email, 'email_verified', true),
       'email', now(), now(), now()
from auth.users au
where au.email in ('student@usp.test', 'student2@usp.test', 'staff@usp.test', 'admin@usp.test')
  and not exists (select 1 from auth.identities i where i.user_id = au.id);

update public.profiles set role = 'staff' where id = '00000000-0000-4000-8000-0000000000a3';
update public.profiles set role = 'admin' where id = '00000000-0000-4000-8000-0000000000a4';
