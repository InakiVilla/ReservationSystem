-- Refuse to run anywhere that already has real users: this file is for local development only.
do $$
begin
  if exists (select 1 from auth.users where email not like '%@usp.test') then
    raise exception 'seed-dev.sql refused: this database has real users. It is for local development only.';
  end if;
end $$;

-- Development only. Never push this file to production: it creates accounts with a known password.
-- Local test users. Password for all: password123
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
