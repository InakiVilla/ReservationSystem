-- A checked-in booking still owns its block. Before this, check_in moved the items to 'completed', which the
-- constraint did not cover, so after an early check-in someone else could book the same block.
-- If this fails with "conflicting key value violates exclusion constraint", that has already happened: find
-- the two bookings that share a block and cancel one, then run the migration again.
alter table public.reservation_items drop constraint no_overlap;
alter table public.reservation_items add constraint no_overlap
  exclude using gist (facility_id with =, period with &&)
  where (status in ('pending', 'approved', 'completed'));
