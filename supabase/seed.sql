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
