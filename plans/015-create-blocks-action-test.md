# Plan 015: Unit-test the `createBlock` admin action (it now calls `create_blocks`)

> **Executor instructions**: Follow this plan step by step. Run every
> verification command and confirm the expected result before moving to the
> next step. If anything in the "STOP conditions" section occurs, stop and
> report — do not improvise. When done, update the status row for this plan
> in `plans/README.md` — unless a reviewer dispatched you and told you they
> maintain the index.
>
> **Drift check (run first)**: `grep -n "create_blocks" src/app/admin/actions.ts`
> must show one `supabase.rpc("create_blocks", {` call. If it shows `create_block"` (singular) in a loop, the
> audit fixes are missing: STOP.

## Status

- **Priority**: P2
- **Effort**: S
- **Risk**: LOW (test file only)
- **Depends on**: none
- **Category**: tests
- **Planned at**: commit `d5707dd` plus the uncommitted audit fixes, 2026-11-21

## Why this matters

`createBlock` in `src/app/admin/actions.ts` used to loop over `create_block`. It now makes one call to the SQL function `create_blocks`, so a conflict in any range saves none of them. The only test of that file checks the expired-session case. A typo in the RPC name, a wrong argument name, or a broken merge of back-to-back blocks would pass every current test and only show up when an admin blocks a court.

## Current state

`src/app/admin/actions.ts` lines 61-87 (the function under test):

```ts
export async function createBlock(input: {
  facilityId: string;
  date: string;
  blockStarts: string[];
  reason: string;
}): Promise<ActionResult> {
  const supabase = await createClient();
  if (!(await signedIn(supabase))) return SIGN_IN;
  const { data: rows, error: availabilityError } = await supabase.rpc("get_availability", { p_date: input.date });
  if (availabilityError) return { ok: false, error: adminError(availabilityError.message) };

  const wanted = new Set(input.blockStarts.map((s) => new Date(s).getTime()));
  const blocks = rows
    .filter((r) => r.facility_id === input.facilityId && r.block_start && wanted.has(new Date(r.block_start).getTime()))
    .map((r) => ({ start: r.block_start, end: r.block_end }));
  if (blocks.length === 0) return { ok: false, error: "Pick at least one block." };

  // One call, one transaction: a conflict in any range saves none of them.
  const { error } = await supabase.rpc("create_blocks", {
    p_facility_id: input.facilityId,
    p_ranges: mergeConsecutive(blocks),
    p_reason: input.reason.trim(),
  });
  if (error) return { ok: false, error: adminError(error.message) };
  refresh();
  return { ok: true };
}
```

`adminError` maps `BLOCK_CONFLICT: <codes>` to ``These requests overlap: <codes>. Reject them first.`` (lines 13-14 of the same file).

`mergeConsecutive` (`src/lib/calendar-grid.ts:54-63`) joins blocks where one ends exactly when the next starts.

Existing test to extend — `tests/unit/admin-actions.test.ts` (the whole header, which sets up the mocks):

```ts
import { beforeEach, describe, expect, test, vi } from 'vitest'

const { getUser, rpc } = vi.hoisted(() => ({ getUser: vi.fn(), rpc: vi.fn() }))

vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({ auth: { getUser }, rpc }),
}))
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))

import { createBlock, decideReservation, verifyPayment } from '@/app/admin/actions'
import { checkIn } from '@/app/verify/[token]/actions'

const SIGN_IN = { ok: false, error: 'Please sign in again.' }

beforeEach(() => {
  getUser.mockReset()
  rpc.mockReset()
  getUser.mockResolvedValue({ data: { user: null } })
})
```

Style: single quotes, no semicolons, `describe`/`test`, `vi.fn()` mocks. The existing `describe('expired session', ...)` block follows the header; leave it alone.

## Commands you will need

| Purpose | Command | Expected on success |
|---|---|---|
| This test file | `npx vitest run tests/unit/admin-actions.test.ts` | all pass |
| All unit tests | `npm test` | all pass |
| Lint | `npx eslint tests` | exit 0 |

## Scope

**In scope**: `tests/unit/admin-actions.test.ts`

**Out of scope**: `src/app/admin/actions.ts` (do not change the action to make a test pass; if a test fails, report it) and every other file.

## Git workflow

Branch `feat/usp-reservations-overhaul`; one commit `test(admin): cover createBlock and the create_blocks call`; do not push.

## Steps

### Step 1: Add a `describe('createBlock')` block at the end of the file

Append exactly this. It signs the user in, queues the two RPC answers in order (first `get_availability`, then `create_blocks`), and checks what was sent.

```ts
const row = (start: string, end: string, facility = 'f1') => ({
  facility_id: facility,
  slug: 'court',
  block_start: start,
  block_end: end,
  state: 'open',
})
const SATURDAY = [
  row('2026-11-28T09:00:00+08:00', '2026-11-28T11:00:00+08:00'),
  row('2026-11-28T11:00:00+08:00', '2026-11-28T13:00:00+08:00'),
  row('2026-11-28T15:00:00+08:00', '2026-11-28T17:00:00+08:00'),
  row('2026-11-28T09:00:00+08:00', '2026-11-28T11:00:00+08:00', 'other-court'),
]
const input = (blockStarts: string[]) => ({
  facilityId: 'f1',
  date: '2026-11-28',
  blockStarts,
  reason: '  repairs  ',
})

describe('createBlock', () => {
  beforeEach(() => {
    getUser.mockResolvedValue({ data: { user: { id: 'admin-1' } } })
    rpc.mockResolvedValueOnce({ data: SATURDAY, error: null }).mockResolvedValueOnce({ error: null })
  })

  test('sends every range in one create_blocks call and joins back-to-back blocks', async () => {
    const result = await createBlock(
      input(['2026-11-28T09:00:00+08:00', '2026-11-28T11:00:00+08:00', '2026-11-28T15:00:00+08:00']),
    )
    expect(result).toEqual({ ok: true })
    expect(rpc).toHaveBeenCalledTimes(2)
    expect(rpc).toHaveBeenNthCalledWith(1, 'get_availability', { p_date: '2026-11-28' })
    expect(rpc).toHaveBeenNthCalledWith(2, 'create_blocks', {
      p_facility_id: 'f1',
      p_ranges: [
        { start: '2026-11-28T09:00:00+08:00', end: '2026-11-28T13:00:00+08:00' },
        { start: '2026-11-28T15:00:00+08:00', end: '2026-11-28T17:00:00+08:00' },
      ],
      p_reason: 'repairs',
    })
  })

  test('ignores blocks that belong to another court', async () => {
    await createBlock(input(['2026-11-28T09:00:00+08:00']))
    const sent = rpc.mock.calls[1][1].p_ranges
    expect(sent).toEqual([{ start: '2026-11-28T09:00:00+08:00', end: '2026-11-28T11:00:00+08:00' }])
  })

  test('asks for at least one block when nothing matches, and never calls create_blocks', async () => {
    const result = await createBlock(input(['2026-11-28T20:00:00+08:00']))
    expect(result).toEqual({ ok: false, error: 'Pick at least one block.' })
    expect(rpc).toHaveBeenCalledTimes(1)
  })

  test('turns a booking conflict into a plain message', async () => {
    rpc.mockReset()
    rpc
      .mockResolvedValueOnce({ data: SATURDAY, error: null })
      .mockResolvedValueOnce({ error: { message: 'BLOCK_CONFLICT: USP-1128-001, USP-1128-002' } })
    const result = await createBlock(input(['2026-11-28T09:00:00+08:00']))
    expect(result).toEqual({
      ok: false,
      error: 'These requests overlap: USP-1128-001, USP-1128-002. Reject them first.',
    })
  })
})
```

Note: the top-level `beforeEach` resets `rpc` and sets `getUser` to "no user" first; the `beforeEach` inside `describe('createBlock')` then signs in and queues the answers. Do not move the new block above the header.

**Verify**: `npx vitest run tests/unit/admin-actions.test.ts` → 9 tests pass (5 existing + 4 new).

### Step 2: Prove the tests have teeth

Temporarily change `"create_blocks"` to `"create_block"` in `src/app/admin/actions.ts` and run `npx vitest run tests/unit/admin-actions.test.ts`: the first new test (`sends every range in one create_blocks call...`) fails. Revert the change (`git checkout -- src/app/admin/actions.ts` would also discard the audit fixes, so undo by hand, not with git).

**Verify**: after reverting, `npm test` → all pass; `git diff --stat` shows only `tests/unit/admin-actions.test.ts`.

## Test plan

The four tests above: one-call merge, other-court filter, empty selection, conflict message. Structural pattern: the existing `describe('expired session')` in the same file.

## Done criteria

- [ ] `npx vitest run tests/unit/admin-actions.test.ts` → 9 passed
- [ ] `npm test` and `npx eslint tests` exit 0
- [ ] `git diff --stat` lists only `tests/unit/admin-actions.test.ts`
- [ ] `plans/README.md` status row updated

## STOP conditions

- The Drift check fails.
- A new test fails and the cause looks like a bug in `actions.ts` (not in the test): report the bug, do not edit the action.
- The mock shape differs from the excerpt (for example `createClient` no longer returns `{ auth: { getUser }, rpc }`).

## Maintenance notes

- If `createBlock` starts doing more RPC calls (for example an audit write), the `toHaveBeenCalledTimes(2)` assertions are meant to fail so the author looks at the order.
- Atomicity itself (a conflicting range saves nothing) is tested in SQL, in `supabase/tests/database/04_fixes.test.sql`; this file only tests that the action calls the right function with the right data.
