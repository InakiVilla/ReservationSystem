-- Enums
create type public.user_role as enum ('student', 'staff', 'board', 'admin');
create type public.facility_type as enum ('basketball', 'volleyball', 'pickleball', 'football');
create type public.facility_status as enum ('available', 'unavailable', 'maintenance');
create type public.reservation_status as enum ('pending', 'approved', 'rejected', 'cancelled', 'completed');
create type public.payment_status as enum ('not_required', 'unpaid', 'submitted', 'verified');

-- Tables
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  role public.user_role not null default 'student',
  created_at timestamptz not null default now()
);

create table public.facilities (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  type public.facility_type not null,
  location text not null,
  description text not null default '',
  capacity int,
  rate_php numeric(10, 2),
  status public.facility_status not null default 'available',
  image_path text,
  sort int not null default 0
);

create table public.facility_hours (
  id uuid primary key default gen_random_uuid(),
  facility_id uuid not null references public.facilities (id) on delete cascade,
  weekday smallint not null check (weekday between 0 and 6),
  opens time not null,
  closes time not null,
  block_minutes int not null default 120,
  unique (facility_id, weekday)
);

create table public.facility_blocks (
  id uuid primary key default gen_random_uuid(),
  facility_id uuid not null references public.facilities (id) on delete cascade,
  period tstzrange not null,
  reason text not null default '',
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now()
);

create table public.reservations (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  user_id uuid not null references public.profiles (id),
  status public.reservation_status not null default 'pending',
  booking_date date not null,
  subtotal_php numeric(10, 2) not null default 0,
  discount_php numeric(10, 2) not null default 0,
  total_php numeric(10, 2) not null default 0,
  payment_status public.payment_status not null default 'unpaid',
  payment_ref text,
  decided_by uuid references public.profiles (id),
  decided_at timestamptz,
  decision_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.reservation_items (
  id uuid primary key default gen_random_uuid(),
  reservation_id uuid not null references public.reservations (id) on delete cascade,
  facility_id uuid not null references public.facilities (id),
  period tstzrange not null,
  status public.reservation_status not null default 'pending'
);

create table public.check_in_tokens (
  id uuid primary key default gen_random_uuid(),
  reservation_id uuid not null unique references public.reservations (id) on delete cascade,
  token text not null unique,
  checked_in_at timestamptz,
  checked_in_by uuid references public.profiles (id)
);

create table public.audit_log (
  id bigserial primary key,
  actor_id uuid,
  action text not null,
  entity text not null,
  entity_id uuid,
  details jsonb,
  created_at timestamptz not null default now()
);

create index reservations_user_idx on public.reservations (user_id);
create index reservation_items_reservation_idx on public.reservation_items (reservation_id);
create index facility_blocks_facility_idx on public.facility_blocks (facility_id);

-- updated_at
create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end $$;

create trigger reservations_updated_at before update on public.reservations
  for each row execute function public.set_updated_at();

-- Profile row for every new auth user
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''));
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Admin check used by policies
create function public.is_admin() returns boolean
language sql security definer stable set search_path = '' as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'admin');
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- RLS on everything
alter table public.profiles enable row level security;
alter table public.facilities enable row level security;
alter table public.facility_hours enable row level security;
alter table public.facility_blocks enable row level security;
alter table public.reservations enable row level security;
alter table public.reservation_items enable row level security;
alter table public.check_in_tokens enable row level security;
alter table public.audit_log enable row level security;

create policy facilities_read on public.facilities for select to anon, authenticated using (true);
create policy facilities_admin on public.facilities for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy hours_read on public.facility_hours for select to anon, authenticated using (true);
create policy hours_admin on public.facility_hours for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy blocks_read on public.facility_blocks for select to authenticated using (true);
create policy blocks_admin on public.facility_blocks for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy reservations_read on public.reservations for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());

create policy items_read on public.reservation_items for select to authenticated
  using (public.is_admin() or exists (
    select 1 from public.reservations r
    where r.id = reservation_id and r.user_id = (select auth.uid())));

create policy tokens_read on public.check_in_tokens for select to authenticated
  using (public.is_admin() or exists (
    select 1 from public.reservations r
    where r.id = reservation_id and r.user_id = (select auth.uid())));

create policy profiles_read on public.profiles for select to authenticated
  using (id = (select auth.uid()) or public.is_admin());
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy audit_read on public.audit_log for select to authenticated using (public.is_admin());

-- Grants. Supabase's default privileges hand every new table broad access to
-- anon and authenticated, so strip it first and grant back only what is needed.
revoke all on public.profiles, public.facilities, public.facility_hours, public.facility_blocks,
  public.reservations, public.reservation_items, public.check_in_tokens, public.audit_log
  from anon, authenticated;
revoke all on sequence public.audit_log_id_seq from anon, authenticated;

grant select on public.facilities, public.facility_hours to anon, authenticated;
grant insert, update, delete on public.facilities, public.facility_hours, public.facility_blocks to authenticated;
grant select on public.facility_blocks, public.reservations, public.reservation_items,
  public.check_in_tokens, public.profiles, public.audit_log to authenticated;
grant update (full_name) on public.profiles to authenticated;
