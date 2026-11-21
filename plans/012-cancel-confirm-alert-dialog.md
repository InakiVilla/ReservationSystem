# Plan 012: Cancelling a booking asks for confirmation in a Base UI AlertDialog, not `window.confirm`

> **Executor instructions**: Follow this plan step by step. Run every
> verification command and confirm the expected result before moving to the
> next step. If anything in the "STOP conditions" section occurs, stop and
> report. Do not improvise. When done, update the status row for this plan
> in `plans/README.md`, unless a reviewer dispatched you and told you they
> maintain the index.
>
> **Drift check (run first)**: `git diff --stat f6f0f9c..HEAD -- src/app/passes/pass-view.tsx tests/e2e/helpers.ts`
> Expected: only copy casing and font-variable edits from Plan 004. Anything else: STOP.

## Status

- **Priority**: P3
- **Effort**: S
- **Risk**: LOW
- **Depends on**: plans/004-*.md
- **Category**: tech-debt (UI libraries)
- **Planned at**: commit `f6f0f9c`, 2026-11-21

## Why this matters

The owner's standing rule is to use established libraries, from Emil Kowalski's `pick-ui-library` list, instead of hand-built UI. Cancelling a request currently uses the browser's `window.confirm`: an unstyled system popup that breaks the page's look and cannot show the booking details. Base UI's `AlertDialog` is the list's pick for confirmations. It is already installed, and it handles the focus trap, Escape and returning focus.

## Current state

`src/app/passes/pass-view.tsx:76-86`:

```tsx
const cancel = () => {
  if (!active || !window.confirm(`Cancel ${active.code}? The time will be freed for others.`)) return;
  startTransition(async () => {
    const res = await cancelReservation(active.id);
    if (res.ok) {
      toast("Request cancelled.");
      router.refresh();
    } else {
      toast.error(res.error ?? "Something went wrong. Try again.");
    }
  });
};
```

The trigger is a button with the text `Cancel request` (search the file for `Cancel request`).

**Test contract.** `tests/e2e/helpers.ts:42-55` (`cancelAll`) accepts native dialogs with `page.on('dialog', (dialog) => dialog.accept())`, clicks `button:has-text("Cancel request")`, then waits for `text=Request cancelled.`. That no longer works once there is no native dialog, so this plan updates `cancelAll`.

**Library facts.** Use `import { AlertDialog } from "@base-ui/react/alert-dialog"`. Its parts are `Root`, `Trigger`, `Portal`, `Backdrop`, `Popup`, `Title`, `Description` and `Close` (verified in `node_modules/@base-ui/react/alert-dialog/index.parts.d.ts`). Read `node_modules/@base-ui/react/docs/react/components/alert-dialog.md`.

## Commands you will need

| Purpose | Command | Expected |
|---|---|---|
| Passes spec | `npx playwright test tests/e2e/passes-cancel.spec.ts` | passed |
| All e2e | `npm run test:e2e` | all passed |
| Typecheck / lint | `npx tsc --noEmit`, `npm run lint` | exit 0 |

## Scope

**In scope**:
- `src/app/passes/pass-view.tsx`: `cancel` and its trigger
- `src/app/globals.css`: add `.confirm-dialog*` rules
- `tests/e2e/helpers.ts`: `cancelAll` only
- `tests/e2e/passes-cancel.spec.ts` (create)

**Out of scope**:
- `cancelReservation` (`src/app/passes/actions.ts`).
- The toast text `Request cancelled.`. `cancelAll` waits for it.

## Steps

### Step 1: Write the failing spec

Create `tests/e2e/passes-cancel.spec.ts`. Run it serially, and call `cancelAll(browser, USERS.student)` in `beforeAll` and `afterAll` as `booking.spec.ts` does. Then:

1. Book a block with `bookBlock(page, { facility: 'basketball', date: nextWeekday(), time: '7:00–9:00 PM' })`.
2. Go to `/passes` and click `Cancel request`.
3. `getByRole('alertdialog')` is visible and contains the reservation code.
4. Press `Escape`. The dialog is hidden and the booking still shows.
5. Open it again and click `getByRole('button', { name: 'Cancel booking' })`. `text=Request cancelled.` is visible.

**Verify**: the spec fails at step 3 (Playwright auto-dismisses the native confirm).

### Step 2: Replace `window.confirm`

- Change `cancel` to `confirmCancel`: the same body without the `window.confirm` guard.
- Wrap the existing `Cancel request` button as `<AlertDialog.Root><AlertDialog.Trigger render={<button ...existing props />}>Cancel request</AlertDialog.Trigger>`.
- Inside the root, add `<AlertDialog.Portal><AlertDialog.Backdrop className="confirm-dialog__backdrop" /><AlertDialog.Popup className="confirm-dialog">`.
- In the popup:
  - `<AlertDialog.Title>Cancel {active.code}</AlertDialog.Title>`
  - `<AlertDialog.Description>The time will be freed for others.</AlertDialog.Description>`
  - two buttons: `<AlertDialog.Close className="ghost-button">Keep it</AlertDialog.Close>`, and `<AlertDialog.Close className="ink-button" onClick={confirmCancel}>Cancel booking</AlertDialog.Close>`

CSS, with the Plan 004 tokens:

- `.confirm-dialog__backdrop { position: fixed; inset: 0; z-index: 70; background: rgba(17,24,39,.45) }`
- `.confirm-dialog { position: fixed; z-index: 71; top: 50%; left: 50%; transform: translate(-50%,-50%); width: min(92vw, 420px); padding: 24px; background: var(--surface-card); border: 2px solid var(--ink); border-radius: 16px }`
- Title in Fredoka 24px, description 16px `var(--text-2)`, buttons right-aligned with a 12px gap.

**Verify**: spec steps 3–4 pass.

### Step 3: Update `cancelAll`

In `tests/e2e/helpers.ts`, remove `page.on('dialog', ...)`. After `await cancel.click()`, add `await page.getByRole('button', { name: 'Cancel booking' }).click()`.

**Verify**: the full `passes-cancel.spec.ts` passes. `npx playwright test tests/e2e/booking.spec.ts` passes, since it uses `cancelAll`.

### Step 4: Regression and commit

**Verify**: `npm run test:e2e` passes. `grep -rn "window.confirm" src` returns nothing.

Commit: `refactor(passes): Base UI AlertDialog for cancelling instead of window.confirm`

## Done criteria

- [ ] new spec and all e2e pass
- [ ] `grep -rn "window.confirm\|page.on('dialog'" src tests` returns nothing

## STOP conditions

- `AlertDialog.Close` with `onClick` closes the dialog before `confirmCancel` runs, so no toast appears. Then call `confirmCancel` from a plain button and close the dialog through a controlled `open` state; if that is still wrong, STOP.

## Maintenance notes

Every destructive confirmation in the app uses this pattern from now on. The admin desk's reject and block actions are candidates for a later pass; see the Deferred section in `plans/README.md`.
