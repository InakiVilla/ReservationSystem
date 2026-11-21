# Plan 014: Cap waiting blocks per person, and make the cap race-proof

> **Executor instructions**: Follow this plan step by step. Run every
> verification command and confirm the expected result before moving to the
> next step. If anything in the "STOP conditions" section occurs, stop and
> report — do not improvise. When done, update the status row for this plan
> in `plans/README.md` — unless a reviewer dispatched you and told you they
> maintain the index.
>
> **Drift check (run first)**: the audit-fix work from 2026-11-21 may still be
> uncommitted. Run `git status --short` and confirm
> `supabase/migrations/20261121000004_fixes.sql` and `supabase/tests/database/04_fixes.test.sql` exist.
> Then `grep -n "TOO_MANY_PENDING" supabase/migrations/20261121000004_fixes.sql src/lib/booking-errors.ts`
> must show both files. If not, STOP.

## Status

- **Priority**: P2
- **Effort**: S
- **Risk**: LOW
- **Depends on**: plans/013-sql-tests-without-docker.md (needed only to run the SQL tests without Docker; skip the dependency if the executor has Docker and uses `npm run db:test`)
- **Category**: bug
- **Planned at**: commit `d5707dd` plus the uncommitted audit fixes, 2026-11-21

## Why this matters

`create_reservation` stops a student from having more than 3 *requests* waiting for a decision. But one request can hold up to 10 blocks (5 courts, 2 blocks each per day), so one student can still hold about 30 blocks that nobody else can book. Also the check is "count, then insert" with nothing locking the student, so two requests sent at the same moment both see the same count and both pass. After this plan the cap is on *blocks* (6 waiting at most), and requests from the same student are processed one at a time.

## Current state

- `supabase/migrations/20261121000004_fixes.sql` — replaces `create_reservation` (this plan replaces it once more, in a new migration). Relevant lines:

```sql
-- line 41
  select p.role into v_role from public.profiles p where p.id = v_uid;
...
-- lines 54-59
  -- Waiting requests hold their slots, so one person may not hold too many at once.
  if v_role <> 'admin' and (
    select count(*) from public.reservations res where res.user_id = v_uid and res.status = 'pending'
  ) >= 3 then
    raise exception 'TOO_MANY_PENDING: wait for a decision first';
  end if;
```

- `src/lib/booking-errors.ts` — maps the SQL error prefix to user text:
  `["TOO_MANY_PENDING", "You have 3 requests waiting. Wait for a decision before booking more."],`
- `tests/unit/booking-errors.test.ts` line 17 has the same text in a `test.each` row.
- `supabase/tests/database/04_fixes.test.sql` lines for the cap and the cancel test (see Step 3). Its helpers `pg_temp.it(slug, day, start_hour, end_hour)`, `pg_temp.book(day, items)` and `pg_temp.as_user(uuid)` are defined at the top of that file.
- Convention for changing a function after it shipped: never edit an old migration. Add a new migration with `create or replace function` (see how `20261121000004_fixes.sql` does it). The migration must contain the whole function body.
- Role rules: `admin` is exempt from the cap (admin bookings are auto-approved and never pending).

## Commands you will need

| Purpose | Command | Expected on success |
|---|---|---|
| SQL tests, no Docker (needs plan 013) | `npm run db:test:lite` | `ALL OK: <n> checks` |
| SQL tests with Docker | `npm run db:reset && npm run db:test` | all pass |
| Unit tests | `npm test` | all pass |
| Types | `npx tsc --noEmit` | exit 0 |

## Scope

**In scope**:
- `supabase/migrations/20261121000005_pending_cap_by_blocks.sql` (create)
- `supabase/tests/database/04_fixes.test.sql`
- `src/lib/booking-errors.ts`
- `tests/unit/booking-errors.test.ts`

**Out of scope**:
- `20261121000004_fixes.sql` and every older migration (already applied on the cloud dev project).
- Applying the migration to any cloud project. The owner does that.
- `supabase/tests/database/02_booking.test.sql` — it passes unchanged; do not edit it.

## Git workflow

- Branch `feat/usp-reservations-overhaul`; one commit `fix(booking): cap waiting blocks per person, serialize per user`; do not push.

## Steps

### Step 1: Create the migration

Create `supabase/migrations/20261121000005_pending_cap_by_blocks.sql`. Start from a **copy of the whole `create or replace function public.create_reservation(...)` statement in `20261121000004_fixes.sql` (lines 7-163)** and make exactly these two changes. Do not change anything else in the function.

Change 1 — lock the student's profile row so their requests run one after another (line 41 becomes):

```sql
  -- "for update" makes two simultaneous requests from one person wait for each other, so the cap below is exact.
  select p.role into v_role from public.profiles p where p.id = v_uid for update;
```

Change 2 — replace the whole cap block (lines 54-59) with a cap on blocks, counting the blocks in this request too:

```sql
  -- Waiting blocks hold their slots, so one person may not hold too many at once (6 blocks = 12 hours).
  if v_role <> 'admin' and jsonb_array_length(p_items) + (
    select count(*) from public.reservation_items i
    join public.reservations res on res.id = i.reservation_id
    where res.user_id = v_uid and res.status = 'pending'
  ) > 6 then
    raise exception 'TOO_MANY_PENDING: wait for a decision first';
  end if;
```

(`jsonb_array_length(p_items)` is safe here: the `EMPTY` check above it already rejected null and non-array input.)

Update the first comment line of the file to say it replaces `create_reservation` from migration 4. Do not repeat the `verify_payment` or `create_blocks` statements.

**Verify**: `grep -c "for update" supabase/migrations/20261121000005_pending_cap_by_blocks.sql` → `1`; `grep -c "> 6" supabase/migrations/20261121000005_pending_cap_by_blocks.sql` → `1`.

### Step 2: Update the user-facing text

In `src/lib/booking-errors.ts` replace the `TOO_MANY_PENDING` line with:
`["TOO_MANY_PENDING", "You have 6 blocks waiting for a decision. Wait before booking more."],`

In `tests/unit/booking-errors.test.ts` line 17 use the same string as the expected value.

**Verify**: `npm test -- booking-errors` → passes.

### Step 3: Update `04_fixes.test.sql`

The first section currently books three one-block requests and expects the fourth to fail. Replace the section from the comment `-- Waiting requests are capped at 3 per person.` up to and including the `lives_ok` that cancels the basketball request (the one named `'student cancels the basketball request (unpaid, 180)'`) with this. The number of checks stays 12, so `select plan(12);` does not change.

```sql
-- Waiting blocks are capped at 6 per person.
call pg_temp.as_user('00000000-0000-4000-8000-0000000000a1');
select lives_ok($$select * from pg_temp.book(0, jsonb_build_array(
  pg_temp.it('basketball', 0, 19, 21), pg_temp.it('basketball', 0, 21, 23)))$$, 'request of 2 blocks (2 waiting)');
select lives_ok($$select * from pg_temp.book(0, jsonb_build_array(
  pg_temp.it('pickleball-1', 0, 19, 21), pg_temp.it('pickleball-1', 0, 21, 23)))$$, 'request of 2 more (4 waiting)');
select lives_ok($$select * from pg_temp.book(0, jsonb_build_array(
  pg_temp.it('pickleball-2', 0, 19, 21), pg_temp.it('pickleball-2', 0, 21, 23)))$$, 'request of 2 more (6 waiting)');
select throws_like(
  $$select * from pg_temp.book(0, jsonb_build_array(pg_temp.it('pickleball-3', 0, 19, 21)))$$,
  'TOO_MANY_PENDING%', 'a seventh waiting block is refused');

-- A payment cannot be verified on a cancelled reservation.
select lives_ok(
  $$select public.cancel_reservation((select r.id from public.reservations r
     join public.reservation_items i on i.reservation_id = r.id
     where r.user_id = '00000000-0000-4000-8000-0000000000a1'
       and i.facility_id = (select id from public.facilities where slug = 'basketball') limit 1))$$,
  'student cancels the basketball request (unpaid, 360)');
```

Leave the rest of the file as it is.

**Verify**: `npm run db:test:lite` (or `npm run db:test`) → `04_fixes.test.sql: 12/12 ok` and `ALL OK`. Also confirm `02_booking.test.sql` is still `33/33 ok` without edits. If a check named in this step fails, STOP.

### Step 4: Prove the cap counts blocks

Temporarily (do not commit) change `> 6` in the new migration to `> 60` and run `npm run db:test:lite 04`: expect `not ok - a seventh waiting block is refused (nothing raised)`. Two later checks (`admin saves a clean range`, `the clean range is saved`) also fail because the extra booking now holds a slot; that is expected. Change it back.

**Verify**: after reverting, `npm run db:test:lite` → `ALL OK`.

## Test plan

Covered in Step 3: three 2-block requests succeed (6 blocks), the 7th block is refused, the existing cancel and verify checks still run. The race fix (`for update`) cannot be tested with a single-session SQL test; it is a one-line, well-known pattern, so there is no test for it. Say so in the commit body.

## Done criteria

- [ ] `npm run db:test:lite` (or `db:test`) passes; `04_fixes.test.sql` shows 12/12
- [ ] `npm test` and `npx tsc --noEmit` exit 0
- [ ] `grep -rn "3 requests" src tests` returns nothing
- [ ] `git status` shows only the in-scope files (plus the new migration)
- [ ] `plans/README.md` status row updated

## STOP conditions

- The Drift check fails.
- `02_booking.test.sql` starts failing (it must pass unchanged).
- You find another place that reads the old text "3 requests" (a toast, a spec) that is not listed: report it instead of guessing.
- Pickleball is rate 0 and free; if you find a different rule for who may hold more blocks (for example staff with a higher cap) in `SRS.md`, STOP and ask.

## Maintenance notes

- The number 6 appears in the migration and the user text. If the owner changes it, change both and the test (the SRS still lists "whether pending reservations temporarily block a slot" as an open client question).
- `for update` on the profile row also makes a student's own profile edits wait for an in-flight booking; this is a few milliseconds.
- To apply on the cloud dev project, the owner runs the new migration (for example through the Supabase dashboard or `supabase db push`). This plan does not do it.
