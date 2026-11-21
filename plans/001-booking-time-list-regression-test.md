# Plan 001: The booking time list always sits directly under the date grid, guarded by a test

> **Executor instructions**: Follow this plan step by step. Run every
> verification command and confirm the expected result before moving to the
> next step. If anything in the "STOP conditions" section occurs, stop and
> report. Do not improvise. When done, update the status row for this plan
> in `plans/README.md`, unless a reviewer dispatched you and told you they
> maintain the index.
>
> **Drift check (run first)**: `git diff --stat f6f0f9c -- src/components/ClickSpark.tsx tests/e2e/booking.spec.ts`
> Expected: exactly one changed line in `src/components/ClickSpark.tsx` (the fix below, uncommitted when this plan was written). Anything else is drift: compare against "Current state" and STOP on a mismatch.

## Status

- **Priority**: P1
- **Effort**: S
- **Risk**: LOW
- **Depends on**: none
- **Category**: bug
- **Planned at**: commit `f6f0f9c` plus one uncommitted line in `src/components/ClickSpark.tsx`, 2026-11-21

## Why this matters

On `/booking`, after a student picked a date, "Choose a time" appeared about one screen (roughly 1000px) below the dates, behind blank space, so students thought time selection was gone. The cause was a `h-full` class on the `ClickSpark` wrapper: inside the booking grid it resolved to the full board height. The class has already been removed in the working tree, but nothing stops it coming back. This plan adds a regression test and commits the fix.

## Current state

- `src/components/ClickSpark.tsx` is a vendored React Bits click-spark component. Its root element (around line 469) now reads:

  ```tsx
  <div ref={rootRef} className={`relative isolate w-full ${className}`.trim()} style={style}>
  ```

  Before the fix it was `relative isolate h-full w-full ...`.
- `src/components/motion/Sparks.tsx` wraps `ClickSpark`. It is used twice in `src/app/booking/booking-flow.tsx`: around `<div className="date-row p-2">` (about line 308) and around `<div className="slot-stack">` (about line 326).
- `tests/e2e/booking.spec.ts` runs in serial mode with `beforeAll`/`afterAll` hooks calling `cancelAll(browser, USERS.student)`. Model the new test on its existing test.
- `tests/e2e/helpers.ts` exports:
  - `USERS` (`student: 'student@usp.test'`, `student2`, `admin`)
  - `login(page: Page, email: string)`
  - `nextWeekday(): string` (ISO date)
  - `bookingUrl(facility: string, date: string)`
- `playwright.config.ts` starts or reuses `npm run dev` on `http://localhost:3000` and loads `.env.local`. The seed accounts must exist in the Supabase project that `.env.local` points to (README, "Seed accounts").

## Commands you will need

| Purpose | Command | Expected on success |
|---|---|---|
| One e2e test | `npx playwright test tests/e2e/booking.spec.ts -g "right under"` | `1 passed` |
| Whole booking spec | `npx playwright test tests/e2e/booking.spec.ts` | `2 passed` |
| Typecheck | `npx tsc --noEmit` | exit 0 |

## Scope

**In scope**:
- `src/components/ClickSpark.tsx`: line 469 only, already changed
- `tests/e2e/booking.spec.ts`: add one test

**Out of scope**:
- `src/app/booking/booking-flow.tsx`. Plan 008 restyles it. Do not touch it here.
- Any other `ClickSpark` prop or behaviour.

## Git workflow

- Work on the current branch `feat/usp-reservations-overhaul`. Do not create another branch unless the operator says so.
- Use conventional commits, as in `git log`, for example `fix: harden booking ranges, ...`.
- Do NOT push.

## Steps

### Step 1: Add the regression test

Append to `tests/e2e/booking.spec.ts`:

```ts
test('the time list sits right under the dates', async ({ page }) => {
  await login(page, USERS.student)
  await page.goto(bookingUrl('basketball', nextWeekday()))
  const dates = await page.locator('.date-row').boundingBox()
  const heading = await page.getByRole('heading', { name: 'Choose a time' }).boundingBox()
  // With the bug, the wrapper around .date-row stretched to ~1000px, so this gap was ~750px
  // whatever the number of slots. Fixed, it is the divider plus margins (~100px).
  expect(heading!.y - (dates!.y + dates!.height)).toBeLessThan(160)
})
```

The gap is measured to the "Choose a time" heading, not to the slot list, so it does not depend on how many blocks are open that day. `login`, `USERS`, `bookingUrl` and `nextWeekday` are already imported in this file.

**Verify**: `npx playwright test tests/e2e/booking.spec.ts -g "right under"` gives `1 passed`.

### Step 2: Prove the test guards the bug

Temporarily change line 469 back to `relative isolate h-full w-full`. Run the same command and expect `1 failed`, with the measured gap well over 200. Then restore `relative isolate w-full`.

**Verify**: `git diff src/components/ClickSpark.tsx` shows only the removal of `h-full`. The test passes again.

### Step 3: Commit

```bash
git add src/components/ClickSpark.tsx tests/e2e/booking.spec.ts
git commit -m "fix(booking): time list no longer pushed a screen below the dates"
```

## Test plan

- One new e2e test (Step 1), shown to fail without the fix (Step 2).
- The existing test `a student books a block, then another student sees it held` must still pass.

## Done criteria

- [ ] `npx playwright test tests/e2e/booking.spec.ts` gives `2 passed`
- [ ] `grep -n "h-full" src/components/ClickSpark.tsx` returns no match
- [ ] `git status --short src tests` is clean after the commit
- [ ] `plans/README.md` row 001 updated

## STOP conditions

- The Step 1 test fails WITH the fix in place. That means another layout cause exists; report the measured gap.
- `login` fails because the seed users do not exist. Report it; do not create accounts.

## Maintenance notes

- The 160px threshold was set against today's layout, where the bug produced a gap of about 750px. Plans 004 and 008 enlarge type and spacing. If this test later fails with a gap under 300px, the layout grew, not the bug: raise the threshold to 300, and no further.
- Any wrapper placed between `.date-row` and `.slot-stack` must not use `h-full` or `height: 100%`. The booking board is a grid item, so percentage heights resolve against the stretched row.
