-- A booking or block needs a real start and end. Without this, an item sent with no "end" became
-- the range [start, infinity), which held the court for ever and broke the admin queue.
alter table public.reservation_items
  add constraint reservation_items_period_bounded
  check (not isempty(period) and not lower_inf(period) and not upper_inf(period));

alter table public.facility_blocks
  add constraint facility_blocks_period_bounded
  check (not isempty(period) and not lower_inf(period) and not upper_inf(period));

-- Settings only the database owner can touch (SQL editor or migrations). No grants, no policies.
create table public.app_settings (
  key text primary key,
  value text not null
);
alter table public.app_settings enable row level security;
revoke all on public.app_settings from anon, authenticated;

-- Restrict sign-up to a school domain where it cannot be bypassed: the database. The app's own
-- check only gives a friendlier message. To turn it on:
--   insert into public.app_settings values ('allowed_email_domain', 'usp.edu.ph');
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_domain text;
begin
  select s.value into v_domain from public.app_settings s where s.key = 'allowed_email_domain';
  if coalesce(v_domain, '') <> ''
     and right(lower(coalesce(new.email, '')), length(v_domain) + 1) <> '@' || lower(v_domain) then
    raise exception 'EMAIL_DOMAIN: sign up with your school email (@%)', v_domain;
  end if;

  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''));
  return new;
end $$;
