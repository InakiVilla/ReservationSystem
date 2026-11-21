# Plan 017: Stop `seed-dev.sql` from running against a database with real users

> **Executor instructions**: Follow this plan step by step. Run every
> verification command and confirm the expected result before moving to the
> next step. If anything in the "STOP conditions" section occurs, stop and
> report — do not improvise. When done, update the status row for this plan
> in `plans/README.md` — unless a reviewer dispatched you and told you they
> maintain the index.
>
> **Drift check (run first)**: `ls supabase/seed-dev.sql` must exist and `grep -n "sql_paths" supabase/config.toml`
> must show `sql_paths = ["./seed.sql", "./seed-dev.sql"]`. If not, the audit fixes are missing: STOP.

## Status

- **Priority**: P2
- **Effort**: S
- **Risk**: LOW
- **Depends on**: none (plan 013 gives a no-Docker way to run the check in Step 3, but it is not required)
- **Category**: security
- **Planned at**: commit `d5707dd` plus the uncommitted audit fixes, 2026-11-21

## Why this matters

`supabase/seed-dev.sql` creates four accounts with a known password, one of them an admin. `supabase/config.toml` loads it as part of the seed, so `supabase db reset` (local) uses it, but so would `supabase db push --include-seed` against a real project. Today only a sentence in the README prevents that. After this plan the file refuses to run on any database that already has a real (non-test) user, and the README says why. A brand-new empty production project is not protected by this check; Step 2 covers that with the CLI's per-project seed setting, once the production project exists.

## Current state

`supabase/seed-dev.sql` starts with:

```sql
-- Development only. Never push this file to production: it creates accounts with a known password.
-- Local test users. Password for all: password123
insert into auth.users (
```

All test accounts use the email domain `@usp.test` (`student@usp.test`, `student2@usp.test`, `staff@usp.test`, `admin@usp.test`).

`supabase/config.toml` lines 66-71:

```toml
[db.seed]
# If enabled, seeds the database after migrations during a db reset.
enabled = true
# Specifies an ordered list of seed files to load during db reset.
# Supports glob patterns relative to supabase directory: "./seeds/*.sql"
sql_paths = ["./seed.sql", "./seed-dev.sql"]
```

README "Deploying" step 1 already says: "Never push `seed-dev.sql` (do not use `db push --include-seed`)".

Facts checked on 2026-11-21: the cloud project `usp-reservations-dev` has only the four `@usp.test` accounts, so the guard below will not block it. The owner knows those accounts keep the default password and accepted it for a non-production project.

## Commands you will need

| Purpose | Command | Expected on success |
|---|---|---|
| Local reset (needs Docker) | `npm run db:reset` | exit 0 |
| SQL tests | `npm run db:test` or `npm run db:test:lite` | all pass |

## Scope

**In scope**: `supabase/seed-dev.sql`, `supabase/config.toml` (only if the owner supplies a production project ref in Step 2), `README.md` (one sentence).

**Out of scope**: `supabase/seed.sql`, any migration, and any change to the cloud dev project.

## Git workflow

Branch `feat/usp-reservations-overhaul`; one commit `fix(db): seed-dev.sql refuses to run where real users exist`; do not push.

## Steps

### Step 1: Add the guard

Insert this at the very top of `supabase/seed-dev.sql`, above the existing comment lines:

```sql
-- Refuse to run anywhere that already has real users: this file is for local development only.
do $$
begin
  if exists (select 1 from auth.users where email not like '%@usp.test') then
    raise exception 'seed-dev.sql refused: this database has real users. It is for local development only.';
  end if;
end $$;
```

**Verify** (pick one; the second needs plan 013):
- With Docker: `npm run db:reset` → exit 0 (no real users locally).
- Without Docker: `npm run db:test:lite` → `ALL OK` (the harness loads `seed-dev.sql` into an empty database, so it proves the guard does not block a clean start).

### Step 2: Per-project seed override (only if the owner gives you the production project ref)

If the task description or `plans/README.md` contains a Supabase production project ref, add to `supabase/config.toml` at the end:

```toml
# Never load the development users into the live project (`supabase db push --include-seed`).
[remotes.production]
project_id = "<production project ref>"

[remotes.production.db.seed]
sql_paths = ["./seed.sql"]
```

If no ref is given, skip this step and write in the Status row: "Step 2 skipped: production project does not exist yet".

**Verify**: `npx supabase db reset --help` still runs (config parses): exit 0. If the CLI rejects the file, STOP.

### Step 3: README

In the "Seed accounts" section of `README.md`, replace the sentence "Remove these accounts from any project that is reachable from the internet." with: "`seed-dev.sql` refuses to run on a database that has real users, but it does not protect an empty new project: never push it to production. Remove these accounts from any project that is reachable from the internet and holds real data."

**Verify**: `git diff --stat` lists only in-scope files.

## Test plan

The guard is three lines of SQL and is exercised by the clean-start run in Step 1. A refusal case was checked by hand on 2026-11-21 with a PGlite session: with a user `someone@school.edu` present, running the file raised `seed-dev.sql refused: this database has real users...`. No permanent test is added, because the existing pgTAP files run after the seed and cannot start from a database that already has a real user.

## Done criteria

- [ ] The first statement in `supabase/seed-dev.sql` is the `do $$` guard
- [ ] `npm run db:reset` or `npm run db:test:lite` passes
- [ ] README sentence updated
- [ ] `plans/README.md` status row updated

## STOP conditions

- The Drift check fails.
- After Step 1 a local reset fails with the refusal message: the local database already has a real user; report it (do not delete users).
- The CLI rejects the `[remotes.production]` section.

## Maintenance notes

- If a new test account is added to `seed-dev.sql`, its email must end in `@usp.test`, or the second `db reset` on a seeded database will refuse to run.
- The guard cannot tell a brand-new production project from a local one. That is why Step 2 exists, and why the README warning stays.
