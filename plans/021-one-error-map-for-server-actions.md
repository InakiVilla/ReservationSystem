# Plan 021: Turn database errors into user messages in one place

> **Executor instructions**: Follow this plan step by step. Run every
> verification command and confirm the expected result before moving to the
> next step. If anything in the "STOP conditions" section occurs, stop and
> report. Do not improvise. When done, update the status row for this plan
> in `plans/README.md`, unless a reviewer dispatched you and told you they
> maintain the index.
>
> **Drift check (run first)**: `git diff --stat 96214ea..HEAD -- src/app/admin/actions.ts src/app/booking/actions.ts src/app/passes/actions.ts "src/app/verify/[token]/actions.ts" src/lib/booking-errors.ts tests/unit/booking-errors.test.ts tests/unit/admin-actions.test.ts tests/unit/booking-action.test.ts`
> If any of these files changed since this plan was written, compare the
> "Current state" excerpts against the live code before you go on. If they
> don't match, treat it as a STOP condition.

## Status

- **Priority**: P2
- **Effort**: M
- **Risk**: LOW (copy stays the same; the tests pin it first)
- **Depends on**: none
- **Category**: tech-debt
- **Planned at**: commit `96214ea`, 2026-11-22

## Why this matters

Every Postgres function in this app reports a failure by starting its message with an upper-case code, for example `raise exception 'PAST: that block has already started'`. Five server actions read those codes, and each does it differently:

- one lookup table (`src/lib/booking-errors.ts`)
- one `adminError()` function
- two inline `if`/ternary chains

So the same code can map to different text in different places, and a code missing from a table falls through to "Something went wrong." without anyone noticing. One example: `EMPTY`, raised by `create_reservation`, has no message today.

After this plan:

- there is one module that turns a database error into user text, with per-action overrides where the wording really differs
- a unit test fails whenever a migration raises a code that has no message

## Current state

All files are under `C:\Users\Ethan Leones\Documents\Projects\ReservationSite`, a Next.js 16 + Supabase app. The server actions call Postgres functions with `supabase.rpc(...)`.

**Error codes raised in SQL.** Found with `grep -ohE "raise exception '[A-Z_]+:" supabase/migrations/*.sql | sort -u`:

- `BAD_STATE`, `BLOCKED`, `BLOCK_CONFLICT`, `EMAIL_DOMAIN`, `EMPTY`
- `FACILITY_UNAVAILABLE`, `LIMIT_EXCEEDED`, `NOT_ALLOWED`, `NOT_SIGNED_IN`
- `OUTSIDE_HOURS`, `OUT_OF_WINDOW`, `PAST`, `TOO_MANY_PENDING`

`EMAIL_DOMAIN` is raised by a sign-up trigger. It never reaches a server action's `rpc` call (Supabase Auth returns its own error, and `signUp` in `src/app/(auth)/actions.ts` shows "Could not create the account."), so it stays out of the map.

Postgres also raises two built-in SQLSTATEs that `create_reservation` can hit:

- `23P01`: an exclusion-constraint overlap, meaning someone took the slot
- `23514`: a check violation from a crafted time range

These arrive in `error.code`, not in the message.

**`src/lib/booking-errors.ts`** (whole file, used only by the booking action):

```ts
const BY_CODE: [string, string][] = [
  ["FACILITY_UNAVAILABLE", "This facility is not taking bookings yet."],
  ["OUTSIDE_HOURS", "That time is outside opening hours."],
  ["OUT_OF_WINDOW", "You can book up to 14 days ahead."],
  ["PAST", "That time has already started."],
  ["LIMIT_EXCEEDED", "You can book up to 4 hours per court per day."],
  ["BLOCKED", "That court is closed for maintenance then."],
  ["TOO_MANY_PENDING", "You have 6 blocks waiting for a decision. Wait before booking more."],
  ["NOT_SIGNED_IN", "Please sign in again."],
];

export function mapBookingError(e: { code?: string; message?: string }): string {
  if (e.code === "23P01") return "Someone just took that slot. Pick another time.";
  if (e.code === "23514") return "That time is outside opening hours.";
  const message = e.message ?? "";
  for (const [code, text] of BY_CODE) {
    if (message.startsWith(code)) return text;
  }
  return "Something went wrong. Try again.";
}
```

**`src/app/admin/actions.ts:9-16`**, used by `decideReservation`, `verifyPayment` and `createBlock`:

```ts
function adminError(message: string): string {
  if (message.startsWith("NOT_SIGNED_IN")) return "Please sign in again.";
  if (message.startsWith("NOT_ALLOWED")) return "Only facility staff can do that.";
  if (message.startsWith("BAD_STATE")) return "That request was already handled. Refresh to see it.";
  if (message.startsWith("BLOCK_CONFLICT"))
    return `These requests overlap: ${message.replace(/^BLOCK_CONFLICT:\s*/, "")}. Reject them first.`;
  return "Something went wrong. Try again.";
}
```

The same file, lines 18-26, has its own session check:

```ts
const SIGN_IN: ActionResult = { ok: false, error: "Please sign in again." };

/** An expired session would otherwise reach Postgres as anon and come back as a generic error. */
async function signedIn(supabase: Awaited<ReturnType<typeof createClient>>) {
  const { data: { user } } = await supabase.auth.getUser();
  return Boolean(user);
}
```

**`src/app/passes/actions.ts:15-22`**, inside `cancelReservation`:

```ts
  if (error) {
    const message = error.message.startsWith("PAST")
      ? "That time has already started, so it can't be cancelled."
      : error.message.startsWith("BAD_STATE")
        ? "This request can no longer be cancelled."
        : "Something went wrong. Try again.";
    return { ok: false, error: message };
  }
```

**`src/app/verify/[token]/actions.ts:13-20`**, inside `checkIn`. Here `BAD_STATE` shows the SQL detail text, capitalized, with a full stop added, for example "This pass is not for today.":

```ts
  if (error) {
    if (error.message.startsWith("BAD_STATE")) {
      const text = error.message.replace(/^BAD_STATE:\s*/, "");
      return { ok: false, error: text.charAt(0).toUpperCase() + text.slice(1) + "." };
    }
    if (error.message.startsWith("NOT_ALLOWED")) return { ok: false, error: "Only facility staff can check people in." };
    return { ok: false, error: "Something went wrong. Try again." };
  }
```

**`src/app/booking/actions.ts:30`**: `if (error) return { ok: false, error: mapBookingError(error) };`

`submitReservation`, `cancelReservation` and `checkIn` each do their own inline `supabase.auth.getUser()` check and return `{ ok: false, error: "Please sign in again." }`.

**Conventions.**

- Client code in `src/lib` uses double quotes and semicolons (see `src/lib/booking-errors.ts`).
- Tests in `tests/unit` use single quotes, no semicolons, Vitest, and the `@/` path alias. Copy the mocking pattern of `tests/unit/admin-actions.test.ts`:
  - `vi.hoisted` for `getUser` and `rpc`
  - `vi.mock('@/lib/supabase/server', ...)`
  - `vi.mock('next/cache', ...)`
- The return shapes (`{ ok: boolean; error?: string }` and the booking `SubmitResult`) are used by the components. Do not change them.

## Commands you will need

| Purpose | Command | Expected on success |
|---|---|---|
| Unit tests | `npm test` | exit 0, all files pass |
| One test file | `npx vitest run tests/unit/action-errors.test.ts` | all pass |
| Typecheck | `npx tsc --noEmit` | exit 0, no output |
| Lint | `npm run lint` | exit 0 |
| SQL tests (no DB change, sanity only) | `npm run db:test:lite` | `ALL OK: 66 checks` |

## Scope

**In scope** (the only files you should modify):

- `src/lib/action-errors.ts` (create)
- `src/lib/booking-errors.ts` (delete at the end)
- `src/app/admin/actions.ts`
- `src/app/booking/actions.ts`
- `src/app/passes/actions.ts`
- `src/app/verify/[token]/actions.ts`
- `tests/unit/action-errors.test.ts` (create)
- `tests/unit/booking-errors.test.ts` (delete at the end; its cases move to `action-errors.test.ts`)
- `tests/unit/admin-actions.test.ts` (add cases only)

**Out of scope** (do NOT touch):

- `supabase/migrations/*`: no SQL changes. The codes stay message prefixes. Replacing them with real SQLSTATEs was considered and rejected (see `plans/README.md`).
- `src/app/(auth)/actions.ts`: sign-in and sign-up use Supabase Auth errors, not these codes.
- Any `.tsx` component, and the action return types.
- `tests/e2e/*`.

## Git workflow

- Work on the current branch `feat/usp-reservations-overhaul`. Do not switch branches.
- One commit per step is fine. Message style from `git log`: `refactor(actions): one error map for database errors`.
- Do not push.

## Steps

### Step 1: Pin today's messages with tests before changing anything

Add these cases to `tests/unit/admin-actions.test.ts`, using the mocks already at the top of that file:

- `decideReservation` with `rpc` resolving `{ error: { message: 'BAD_STATE: only pending requests can be decided' } }` returns `{ ok: false, error: 'That request was already handled. Refresh to see it.' }`.
- `verifyPayment` with `{ error: { message: 'NOT_ALLOWED: admin only' } }` returns `{ ok: false, error: 'Only facility staff can do that.' }`.
- `checkIn('t')` with `{ error: { message: 'BAD_STATE: this pass is not for today' } }` returns `{ ok: false, error: 'This pass is not for today.' }`.
- `checkIn('t')` with `{ error: { message: 'NOT_ALLOWED: admin only' } }` returns `{ ok: false, error: 'Only facility staff can check people in.' }`.
- `cancelReservation('r1')` with `{ error: { message: 'PAST: that time has already started' } }` returns `{ ok: false, error: "That time has already started, so it can't be cancelled." }`.
  - Import it from `@/app/passes/actions`.
- `cancelReservation('r1')` with `{ error: { message: 'BAD_STATE: x' } }` returns `{ ok: false, error: 'This request can no longer be cancelled.' }`.
- `cancelReservation('r1')` with `{ error: { message: 'NOT_ALLOWED: not your reservation' } }` returns `{ ok: false, error: 'Something went wrong. Try again.' }`.

In each of these tests, set `getUser.mockResolvedValue({ data: { user: { id: 'u1' } } })` first.

**Verify**: `npx vitest run tests/unit/admin-actions.test.ts` → all pass, 7 more tests than before.

### Step 2: Create `src/lib/action-errors.ts`

Target shape. Match it, including comments:

```ts
/** Database errors start with a code, e.g. "PAST: that block has already started". */
export type ErrorCode =
  | "NOT_SIGNED_IN" | "NOT_ALLOWED" | "BAD_STATE" | "EMPTY" | "OUT_OF_WINDOW"
  | "TOO_MANY_PENDING" | "FACILITY_UNAVAILABLE" | "OUTSIDE_HOURS" | "PAST"
  | "BLOCKED" | "LIMIT_EXCEEDED" | "BLOCK_CONFLICT";

/** Text, or a function of the detail after "CODE: ". */
type Message = string | ((detail: string) => string);

export const ERROR_TEXT: Record<ErrorCode, Message> = {
  NOT_SIGNED_IN: "Please sign in again.",
  NOT_ALLOWED: "Only facility staff can do that.",
  BAD_STATE: "That request was already handled. Refresh to see it.",
  EMPTY: "Pick at least one block.",
  OUT_OF_WINDOW: "You can book up to 14 days ahead.",
  TOO_MANY_PENDING: "You have 6 blocks waiting for a decision. Wait before booking more.",
  FACILITY_UNAVAILABLE: "This facility is not taking bookings yet.",
  OUTSIDE_HOURS: "That time is outside opening hours.",
  PAST: "That time has already started.",
  BLOCKED: "That court is closed for maintenance then.",
  LIMIT_EXCEEDED: "You can book up to 4 hours per court per day.",
  BLOCK_CONFLICT: (codes) => `These requests overlap: ${codes}. Reject them first.`,
};

export const GENERIC = "Something went wrong. Try again.";
export const SIGN_IN = { ok: false as const, error: "Please sign in again." };

/** Turns a Postgres error into text that is safe to show. Unknown errors never leak. */
export function friendlyError(
  e: { code?: string; message?: string },
  overrides: Partial<Record<ErrorCode, Message>> = {},
): string {
  if (e.code === "23P01") return "Someone just took that slot. Pick another time.";
  // 23514: a crafted request with a missing or open-ended time range.
  if (e.code === "23514") return "That time is outside opening hours.";
  const match = /^([A-Z_]+):\s*(.*)$/s.exec(e.message ?? "");
  if (!match || !(match[1] in ERROR_TEXT)) return GENERIC;
  const code = match[1] as ErrorCode;
  const text = code in overrides ? overrides[code]! : ERROR_TEXT[code];
  return typeof text === "function" ? text(match[2]) : text;
}

/** An expired session would otherwise reach Postgres as anon and come back as a generic error. */
export async function signedIn(supabase: { auth: { getUser: () => Promise<{ data: { user: unknown } }> } }) {
  const { data: { user } } = await supabase.auth.getUser();
  return Boolean(user);
}
```

The one `as ErrorCode` cast is allowed: it comes right after the `in` check that proves it. Do not add other casts.

**Verify**: `npx tsc --noEmit` → exit 0.

### Step 3: Write `tests/unit/action-errors.test.ts`

Write it single-quoted, no semicolons, like the other tests.

1. Move every case from `tests/unit/booking-errors.test.ts` here, calling `friendlyError` instead of `mapBookingError`. Keep the expected strings exactly the same.
2. Add: `friendlyError({ message: 'EMPTY: pick at least one block' })` → `'Pick at least one block.'`.
3. Add: an override wins. `friendlyError({ message: 'PAST: x' }, { PAST: 'custom' })` → `'custom'`.
4. Add: a function message gets the detail. `friendlyError({ message: 'BLOCK_CONFLICT: USP-1, USP-2' })` → `'These requests overlap: USP-1, USP-2. Reject them first.'`.
5. Add the **contract test**. It reads every migration, collects the codes, and fails if a code has no message:

```ts
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ERROR_TEXT } from '@/lib/action-errors'

// Raised only by the sign-up trigger; Supabase Auth reports it, not an rpc call.
const NOT_FROM_RPC = new Set(['EMAIL_DOMAIN'])

test('every code a migration raises has a message', () => {
  const dir = join(process.cwd(), 'supabase', 'migrations')
  const sql = readdirSync(dir).map((f) => readFileSync(join(dir, f), 'utf8')).join('\n')
  const codes = new Set([...sql.matchAll(/raise exception '([A-Z_]+):/g)].map((m) => m[1]))
  const missing = [...codes].filter((c) => !NOT_FROM_RPC.has(c) && !(c in ERROR_TEXT))
  expect(missing).toEqual([])
})
```

**Verify**: `npx vitest run tests/unit/action-errors.test.ts` → all pass. Then temporarily delete the `EMPTY` line from `ERROR_TEXT` and run it again: the contract test must fail and list `EMPTY`. Put the line back.

### Step 4: Switch the four action files to `action-errors`

- **`src/app/booking/actions.ts`**:
  - Import `friendlyError`, `SIGN_IN` and `signedIn` from `@/lib/action-errors`.
  - Replace the inline `getUser` block with `if (!(await signedIn(supabase))) return SIGN_IN;`.
  - Replace `mapBookingError(error)` with `friendlyError(error)`.
  - Remove the `mapBookingError` import.
- **`src/app/admin/actions.ts`**:
  - Delete `adminError`, the local `SIGN_IN` and the local `signedIn`. Import them from `@/lib/action-errors`.
  - Each `adminError(x.message)` becomes `friendlyError(x)`, passing the error object, not `.message`.
  - Keep `export type ActionResult` in this file; `admin-desk.tsx` and `block-form.tsx` may import it.
- **`src/app/passes/actions.ts`**:
  - Use `signedIn` and `SIGN_IN`.
  - Replace the ternary with:

```ts
  if (error) {
    return {
      ok: false,
      error: friendlyError(error, {
        PAST: "That time has already started, so it can't be cancelled.",
        BAD_STATE: "This request can no longer be cancelled.",
        NOT_ALLOWED: GENERIC,
      }),
    };
  }
```

- **`src/app/verify/[token]/actions.ts`**:
  - Use `signedIn` and `SIGN_IN`.
  - Replace the error block with:

```ts
  if (error) {
    return {
      ok: false,
      error: friendlyError(error, {
        // The SQL detail is written for staff ("this pass is not for today"), so show it as a sentence.
        BAD_STATE: (detail) => detail.charAt(0).toUpperCase() + detail.slice(1) + ".",
        NOT_ALLOWED: "Only facility staff can check people in.",
      }),
    };
  }
```

**Verify**: `npm test` → exit 0. All Step 1 tests still pass, unchanged.

### Step 5: Delete the old module

Delete `src/lib/booking-errors.ts` and `tests/unit/booking-errors.test.ts`.

**Verify**:

- `grep -rn "booking-errors\|mapBookingError\|adminError\|startsWith(\"" src` → no matches.
- `npx tsc --noEmit` → exit 0.
- `npm test` → exit 0.
- `npm run lint` → exit 0.

## Test plan

- Step 1: 7 characterization tests in `tests/unit/admin-actions.test.ts` pin today's copy for decide, verify-payment, check-in and cancel.
- Step 3: `tests/unit/action-errors.test.ts` gets:
  - the moved booking cases
  - the `EMPTY` case
  - an override case
  - a function-message case
  - the migration contract test
- `tests/unit/booking-action.test.ts` must keep passing with no edits.

## Done criteria

- [ ] `npm test` exits 0. `action-errors.test.ts` exists and its contract test passes.
- [ ] `npx tsc --noEmit` exits 0.
- [ ] `npm run lint` exits 0.
- [ ] `grep -rn "startsWith(\"" src/app` returns no matches.
- [ ] `src/lib/booking-errors.ts` no longer exists.
- [ ] `git status` shows changes only to the in-scope files, plus `plans/README.md`.
- [ ] `plans/README.md` row for 021 updated.

## STOP conditions

Stop and report back if:

- Any excerpt in "Current state" doesn't match the live file.
- A Step 1 characterization test fails before you change any action. That means the copy differs from this plan; report the actual text.
- The contract test finds a code other than `EMPTY` that `ERROR_TEXT` lacks. That means a new migration landed; report the code, don't invent copy for it.
- A component outside the scope fails to typecheck because a return type changed.

## Maintenance notes

- A new `raise exception 'NEW_CODE: ...'` in a migration now fails `npm test` until `ERROR_TEXT` gets a message. That is the point. Add the message, don't add to `NOT_FROM_RPC` unless the code truly never reaches an `rpc` call.
- `TOO_MANY_PENDING` says "6 blocks". That number also lives in `supabase/migrations/20261121000005_pending_cap_by_blocks.sql`. As of 2026-11-22 that migration is not applied to the cloud dev project, so the live cap still uses the older rule.
- Reviewers: check that every override in Step 4 reproduces the Step 1 copy exactly, and that no action still reads `error.message` directly.
