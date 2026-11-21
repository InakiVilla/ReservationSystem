# Plan 013: Run the database tests without Docker (PGlite harness)

> **Executor instructions**: Follow this plan step by step. Run every
> verification command and confirm the expected result before moving to the
> next step. If anything in the "STOP conditions" section occurs, stop and
> report — do not improvise. When done, update the status row for this plan
> in `plans/README.md` — unless a reviewer dispatched you and told you they
> maintain the index.
>
> **Drift check (run first)**: the audit-fix work from 2026-11-21 may still be
> uncommitted. Run `git status --short` and `ls supabase/migrations supabase/tests/database`.
> You must see `20261121000004_fixes.sql`, `seed-dev.sql` and `04_fixes.test.sql`.
> If any is missing, STOP: this plan was written on top of them.

## Status

- **Priority**: P2
- **Effort**: M
- **Risk**: LOW (adds files and one dev dependency; changes no app code)
- **Depends on**: none
- **Category**: dx
- **Planned at**: commit `d5707dd` plus the uncommitted audit fixes, 2026-11-21
- **Approach**: PROPOSED. The owner asked for options for this finding. This plan is option A (an in-process Postgres). Do not start it until the owner has confirmed option A in `plans/README.md` (status `TODO` instead of `PROPOSED`).

## Why this matters

The SQL tests in `supabase/tests/database/` need `supabase start`, which needs Docker. The owner's machine has no Docker and the repo has no CI, so the booking rules in Postgres can go untested. That is not hypothetical: on 2026-11-21 the new booking-code fix looked right but cut `1001` to `100` (`lpad` shortens long strings), and only an ad-hoc test run caught it. This plan keeps that ad-hoc run in the repo as `npm run db:test:lite`: it loads the real migrations and the real test files into PGlite (Postgres compiled to WebAssembly, runs inside Node) in about 10 seconds.

## Current state

- `supabase/migrations/*.sql` — 4 migrations, applied in file-name order. They need: roles `anon` and `authenticated`, schemas `auth` and `extensions`, `auth.uid()`, the extensions `btree_gist` and `pgcrypto` (the code calls `extensions.gen_random_bytes`), and the table `auth.users`.
- `supabase/seed.sql` — facilities and hours. `supabase/seed-dev.sql` — four test users written straight into `auth.users` and `auth.identities`, then promotes two profiles.
- `supabase/tests/database/01..04_*.test.sql` — pgTAP files. They use only these pgTAP functions: `plan`, `finish`, `is`, `ok`, `matches`, `has_table(schema, table, desc)`, `lives_ok`, `throws_ok(sql, sqlstate, msg, desc)`, `throws_like`. Each file starts with `begin;` and ends with `rollback;`.
- `package.json` scripts include `"db:test": "supabase test db"` (needs Docker). Node 20 or newer (see README).
- Style: scripts are plain `.mjs` in `scripts/` (see `scripts/optimize-art.mjs`), no semicolons, single quotes, 2-space indent. Tests elsewhere use Vitest.
- Verified on 2026-11-21 with a scratch version of exactly this harness: 15 + 33 + 6 + 12 = 66 checks pass; with migration 4 left out, 7 of the 12 checks in `04_fixes.test.sql` fail (so the tests are not vacuous).

## Commands you will need

| Purpose | Command | Expected on success |
|---|---|---|
| Install dev dependency | `npm install -D @electric-sql/pglite` | exit 0 |
| Run the SQL tests | `npm run db:test:lite` | last line `ALL OK: 66 checks` (the number grows as tests are added) |
| Prove tests have teeth | `LITE_SKIP_MIGRATION=000004 npm run db:test:lite 04` (Git Bash) or `$env:LITE_SKIP_MIGRATION='000004'; npm run db:test:lite 04` (PowerShell) | exit 1, lines starting `not ok` |
| Lint | `npx eslint scripts supabase` | exit 0, no warnings |
| Unit tests (unchanged) | `npm test` | all pass |

## Scope

**In scope**:
- `scripts/db-test-lite.mjs` (create)
- `supabase/tests/lite/shim-pre.sql` (create)
- `supabase/tests/lite/shim-tap.sql` (create)
- `package.json` and `package-lock.json` (one script, one devDependency)
- `README.md` (one short paragraph in the Tests section)

**Out of scope**:
- Any migration, seed or existing test file. The harness must run them unchanged.
- `supabase test db` and the `db:test` script. They stay as the full-fidelity check.
- CI configuration. A GitHub Actions workflow is a separate, optional follow-up (option B in the owner's notes).

## Git workflow

- Branch: stay on `feat/usp-reservations-overhaul`, as the other plans do.
- One commit. Message style from `git log`: `feat(db): run SQL tests without Docker (PGlite)`.
- Do not push.

## Steps

### Step 1: Install PGlite

Run `npm install -D @electric-sql/pglite`.

**Verify**: `node -e "import('@electric-sql/pglite/contrib/btree_gist').then(m=>console.log(typeof m.btree_gist))"` prints `object`.

### Step 2: Create `supabase/tests/lite/shim-pre.sql`

This stands in for the parts of Supabase the migrations expect. Create it with exactly this content:

```sql
-- Stand-in for the parts of Supabase that the migrations expect. Used only by scripts/db-test-lite.mjs.
create role anon nologin; create role authenticated nologin;
create schema extensions; create schema auth;
create extension pgcrypto with schema extensions;
create table auth.users (
  instance_id uuid, id uuid primary key, aud text, role text, email text, encrypted_password text,
  email_confirmed_at timestamptz, raw_app_meta_data jsonb, raw_user_meta_data jsonb,
  created_at timestamptz, updated_at timestamptz, confirmation_token text, recovery_token text,
  email_change text, email_change_token_new text, email_change_token_current text);
create table auth.identities (
  id uuid primary key, user_id uuid references auth.users (id), provider_id text, identity_data jsonb,
  provider text, created_at timestamptz, updated_at timestamptz, last_sign_in_at timestamptz);
create function auth.uid() returns uuid language sql stable as
  $$ select nullif(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub', '')::uuid $$;
grant usage on schema public, extensions, auth to anon, authenticated;
-- Supabase hands new tables broad access to these roles; the migrations then strip it.
alter default privileges in schema public grant all on tables to anon, authenticated;
alter default privileges in schema public grant all on sequences to anon, authenticated;
```

### Step 3: Create `supabase/tests/lite/shim-tap.sql`

A minimal pgTAP: only the functions listed in "Current state". Each returns `ok - <desc>` or `not ok - <desc> (reason)`. Create it with exactly this content:

```sql
-- Minimal pgTAP: only what supabase/tests/database uses. Returns "ok - ..." or "not ok - ...".
create function plan(int) returns text language sql as $$ select 'plan ' || $1 $$;
create function finish() returns text language sql as $$ select 'done' $$;
create function ok(boolean, text default '') returns text language sql as
  $$ select case when $1 then 'ok - ' else 'not ok - ' end || $2 $$;
create function is(anyelement, anyelement, text default '') returns text language sql as
  $$ select case when $1 is not distinct from $2 then 'ok - ' || $3
       else 'not ok - ' || $3 || ' (got ' || coalesce($1::text, 'NULL') || ', want ' || coalesce($2::text, 'NULL') || ')' end $$;
create function matches(text, text, text default '') returns text language sql as
  $$ select case when $1 ~ $2 then 'ok - ' || $3 else 'not ok - ' || $3 || ' (got ' || coalesce($1, 'NULL') || ')' end $$;
create function has_table(name, name, text default '') returns text language sql as
  $$ select case when exists (select 1 from pg_tables where schemaname = $1 and tablename = $2) then 'ok - ' || $3 else 'not ok - ' || $3 end $$;
create function lives_ok(text, text default '') returns text language plpgsql as $$
begin execute $1; return 'ok - ' || $2;
exception when others then return 'not ok - ' || $2 || ' (raised ' || sqlstate || ': ' || sqlerrm || ')'; end $$;
create function throws_ok(text, text, text, text default '') returns text language plpgsql as $$
begin execute $1; return 'not ok - ' || $4 || ' (nothing raised)';
exception when others then
  if ($2 is null or sqlstate = $2) and ($3 is null or sqlerrm = $3) then return 'ok - ' || $4; end if;
  return 'not ok - ' || $4 || ' (raised ' || sqlstate || ': ' || sqlerrm || ')'; end $$;
create function throws_like(text, text, text default '') returns text language plpgsql as $$
begin execute $1; return 'not ok - ' || $3 || ' (nothing raised)';
exception when others then
  if sqlerrm like $2 then return 'ok - ' || $3; end if;
  return 'not ok - ' || $3 || ' (raised ' || sqlstate || ': ' || sqlerrm || ')'; end $$;
```

### Step 4: Create `scripts/db-test-lite.mjs`

```js
// Runs supabase/tests/database/*.test.sql in PGlite (Postgres in WebAssembly), no Docker needed.
// Each test file gets a fresh database: shim, migrations, seeds, minimal pgTAP, then the file.
// Usage: npm run db:test:lite [name-filter]    LITE_SKIP_MIGRATION=000004 leaves one migration out.
import { PGlite } from '@electric-sql/pglite'
import { btree_gist } from '@electric-sql/pglite/contrib/btree_gist'
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto'
import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const sb = join(dirname(fileURLToPath(import.meta.url)), '..', 'supabase')
const only = process.argv[2]
const skip = process.env.LITE_SKIP_MIGRATION
const read = (...p) => readFileSync(join(sb, ...p), 'utf8')
const sqlFiles = (dir) => readdirSync(join(sb, dir)).filter((f) => f.endsWith('.sql')).sort()

async function freshDb() {
  const db = new PGlite({ extensions: { btree_gist, pgcrypto } })
  await db.exec(read('tests', 'lite', 'shim-pre.sql'))
  for (const m of sqlFiles('migrations')) if (!skip || !m.includes(skip)) await db.exec(read('migrations', m))
  await db.exec(read('seed.sql'))
  await db.exec(read('seed-dev.sql'))
  await db.exec(read('tests', 'lite', 'shim-tap.sql'))
  return db
}

let failed = 0
let passed = 0
for (const file of sqlFiles(join('tests', 'database'))) {
  if (only && !file.includes(only)) continue
  const db = await freshDb()
  let results
  try {
    results = await db.exec(read('tests', 'database', file))
  } catch (e) {
    console.log(`${file}: CRASH ${e.message}`)
    failed++
    continue
  }
  const lines = results
    .flatMap((r) => r.rows.map((row) => Object.values(row)[0]))
    .filter((t) => typeof t === 'string' && /^(not )?ok/.test(t))
  const bad = lines.filter((t) => t.startsWith('not ok'))
  passed += lines.length - bad.length
  failed += bad.length
  console.log(`${file}: ${lines.length - bad.length}/${lines.length} ok`)
  for (const t of bad) console.log(`   ${t}`)
}
console.log(failed ? `FAILED: ${failed}` : `ALL OK: ${passed} checks`)
process.exit(failed ? 1 : 0)
```

Add to `package.json` scripts, right after `db:test`: `"db:test:lite": "node scripts/db-test-lite.mjs",`

**Verify**: `npm run db:test:lite` → four lines `01_rls.test.sql: 15/15 ok`, `02_booking.test.sql: 33/33 ok`, `03_hardening.test.sql: 6/6 ok`, `04_fixes.test.sql: 12/12 ok` (or the current counts), then `ALL OK: 66 checks`, exit 0.

### Step 5: Prove the tests have teeth

**Verify**: run the "Prove tests have teeth" command from the table. Expect exit 1 and several `not ok` lines in `04_fixes.test.sql` (about 7). If it passes with the migration missing, STOP.

### Step 6: README

In the Tests section of `README.md`, directly after the `npm run db:test` line in the code block, add:
`npm run db:test:lite   # same SQL tests in-process, no Docker (approximation: see supabase/tests/lite)`
and below the block one sentence: "`db:test:lite` runs the real migrations and test files in PGlite with a stand-in for Supabase Auth, so use `db:test` before a release."

**Verify**: `npx eslint scripts supabase` → exit 0; `npm test` → all pass.

## Test plan

The harness is its own test: Step 4 (all pass) and Step 5 (fails without migration 4). No new Vitest tests.

## Done criteria

- [ ] `npm run db:test:lite` exits 0 and prints `ALL OK`
- [ ] With `LITE_SKIP_MIGRATION=000004` it exits 1
- [ ] `git status` shows only the in-scope files
- [ ] `npx eslint scripts supabase` and `npm test` exit 0
- [ ] `plans/README.md` status row updated

## STOP conditions

- The Drift check fails (the fixes are missing).
- `npm run db:test:lite` crashes on a migration with an error that mentions a missing role, schema or function: the shim needs extending. Report the exact error instead of editing migrations.
- Any existing test fails only under PGlite and passes under real Postgres (on a machine with Docker, `npm run db:test`). Report which one; do not edit the test.
- You are asked to touch migrations or existing tests to make the harness pass.

## Maintenance notes

- The shim is an approximation. It does not cover GoTrue (real sign-up, JWT signing), PostgREST or RLS behaviour for roles beyond `anon` and `authenticated`. Keep `npm run db:test` (Docker) as the release check.
- When a new test file uses a pgTAP function that is not in `shim-tap.sql` (for example `results_eq`), the run crashes with "function does not exist". Add a minimal version to the shim; do not change the test.
- `seed-dev.sql` inserts into `auth.users` columns that the shim declares. If Supabase adds columns the seed uses, update `shim-pre.sql`.
- Optional follow-up (not in this plan): a GitHub Actions workflow running `supabase start` and `npm run db:test` for full fidelity.
