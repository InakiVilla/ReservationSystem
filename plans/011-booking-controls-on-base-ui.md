# Plan 011: Booking choices are real radio and checkbox controls (Base UI), and the total animates with NumberFlow

> **Executor instructions**: Follow this plan step by step. Run every
> verification command and confirm the expected result before moving to the
> next step. If anything in the "STOP conditions" section occurs, stop and
> report. Do not improvise. When done, update the status row for this plan
> in `plans/README.md`, unless a reviewer dispatched you and told you they
> maintain the index.
>
> **Drift check (run first)**: `git diff --stat f6f0f9c..HEAD -- src/app/booking/booking-flow.tsx`
> Plans 004 and 008 changed this file (copy, thumbnails, headline). Confirm that the four control blocks named in "Current state" still exist and look as quoted. If the structure differs, STOP.

## Status

- **Priority**: P2
- **Effort**: M
- **Risk**: MED (core booking flow; e2e coverage exists)
- **Depends on**: plans/008-*.md (same file, must land first)
- **Category**: tech-debt (UI libraries) + accessibility
- **Planned at**: commit `f6f0f9c`, 2026-11-21

## Why this matters

The owner's standing rule is to use established libraries, from Emil Kowalski's `pick-ui-library` list, instead of hand-built components.

Every choice on the booking page is a plain `<button>` with a CSS "selected" class: the facility, the date, the pickleball court and the time blocks. Screen readers hear "button" with no checked state. Arrow keys do nothing, and the selected state lives only in a class name. Base UI's `RadioGroup` and `Radio` cover single choices, and `CheckboxGroup` and `Checkbox` cover the time blocks (more than one can be picked). They give correct roles, `aria-checked`, roving focus and arrow-key movement.

The order total currently jumps from one value to the next. NumberFlow, the list's pick for changing numbers, ticks it over instead.

`@base-ui/react` 1.7.0 is installed. NumberFlow is not.

## Current state

`src/app/booking/booking-flow.tsx` (structure as of `f6f0f9c`, after Plans 004 and 008):

1. **Facility choice.** `div.facility-choice-row` maps `GROUPS` to `<button key={g} disabled={!available} onClick={() => changeGroup(g)} className={group === g ? "facility-choice facility-choice--selected" : "facility-choice"}>`, with a thumbnail, a name, an optional "Schedule pending" and a check icon when selected.
2. **Pickleball court.** Shown only when `isPickleball`. It maps `courts` to Tailwind-styled `<button onClick={() => setCourtId(c.id)} className={\`px-4 py-2 ... transition-all ${court?.id === c.id ? "bg-amber-400 ... translate-y-[-2px]" : ...}\`}>Court {i + 1}{count badge}</button>`.
3. **Date.** `<Sparks><div className="date-row p-2">` maps `dates` to `<button className={date.iso === dateIso ? "date-tile date-tile--selected relative z-10" : "date-tile relative z-0"} onClick={() => changeDate(date.iso)}>`.
4. **Time blocks.** `<Sparks><div className="slot-stack">` maps `slots` to `<button disabled={!open} onClick={() => toggleSlot(start)} className={!open ? "slot-choice slot-choice--locked" : isSelected ? "slot-choice slot-choice--selected" : "slot-choice"}>`, with a `span.slot-radio`, `strong` time, `small` meta and `span.slot-status`.
5. **Total.** `OrderSummary` (top of the file) renders `{formatPhp(quote.total)}` in the "Total due" row. It is used both live (when `readyToReview`) and inside `.request-success` after sending.

**Test contracts (do not break):**

- `tests/e2e/helpers.ts:35` clicks `button.slot-choice:has-text("<time>")`.
- `tests/e2e/booking.spec.ts:30-32` expects `button.slot-choice:has-text("7:00–9:00 PM")` to be disabled and to contain `Held`.
- `tests/e2e/admin.spec.ts:42` uses `button.slot-choice:not([disabled])`.
- `booking.spec.ts:19-20` expects `.request-success` to contain `Total due` and `₱180.00`.

So slots must still render as `<button class="slot-choice">` with a real `disabled` attribute, and the receipt total must stay plain text.

## Library facts (verified in `node_modules`)

- Base UI renders `Radio.Root` and `Checkbox.Root` as `<span>` by default. Pass `nativeButton render={<button type="button" />}` to get a real `<button>`. See `node_modules/@base-ui/react/docs/react/components/checkbox.md` around line 204.
- Imports:
  - `import { RadioGroup } from "@base-ui/react/radio-group"`
  - `import { Radio } from "@base-ui/react/radio"` (parts `Root`, `Indicator`)
  - `import { CheckboxGroup } from "@base-ui/react/checkbox-group"`
  - `import { Checkbox } from "@base-ui/react/checkbox"` (parts `Root`, `Indicator`)
- The group props are `value`, `onValueChange` and `disabled`. Checked items get `data-checked`; disabled items get `data-disabled` plus the native `disabled` when `nativeButton`. Read `radio.md` and `checkbox-group.md` in the same docs folder before Step 2.
- NumberFlow: `npm i @number-flow/react` (0.6.2, peer `react ^18 || ^19`). Use `import NumberFlow from "@number-flow/react"` and `<NumberFlow value={n} format={{ style: "currency", currency: "PHP", minimumFractionDigits: 2 }} locales="en-US" />`. It renders a custom element with a shadow root, so do not assert its text directly in Playwright (see Step 4).

## Commands you will need

| Purpose | Command | Expected |
|---|---|---|
| Install | `npm i @number-flow/react` | exit 0 |
| Controls spec | `npx playwright test tests/e2e/booking-controls.spec.ts` | all passed |
| Booking and admin e2e | `npx playwright test tests/e2e/booking.spec.ts tests/e2e/admin.spec.ts` | all passed |
| Readability spec | `npx playwright test tests/e2e/readability.spec.ts` | passed |
| Typecheck / lint | `npx tsc --noEmit`, `npm run lint` | exit 0 |

## Scope

**In scope**:
- `src/app/booking/booking-flow.tsx`: the four control blocks and the `OrderSummary` total
- `src/app/globals.css`: change the `--selected`/`--locked` modifier selectors on `.facility-choice`, `.date-tile` and `.slot-choice` to `[data-checked]`/`[data-disabled]`, and add `.court-choice`
- `package.json` and `package-lock.json` (`@number-flow/react`)
- `tests/e2e/booking-controls.spec.ts` (create)

**Out of scope**:
- `changeDate`, `changeGroup`, `toggleSlot`, `submit` and the pricing logic. They keep their exact behaviour. Only how they are triggered changes.
- `src/app/booking/page.tsx`, `actions.ts` and `tests/e2e/helpers.ts`.
- The `Sparks` wrappers. Keep them around the date row and the slot stack.

## Steps

### Step 1: Write the failing spec

Create `tests/e2e/booking-controls.spec.ts` (1440x900, `login(page, USERS.student)`, `bookingUrl('basketball', nextWeekday())`):

1. `getByRole('radiogroup', { name: 'Facility' })` holds `radio`s, and the Basketball radio has `aria-checked="true"`.
2. `getByRole('radiogroup', { name: 'Date' })` has the radio for `nextWeekday()` checked.
3. `getByRole('group', { name: 'Time blocks' })` holds `checkbox`es, and every one is also matched by `button.slot-choice`.
4. Focus the checked date radio and press `ArrowRight`. The URL's `date=` changes to the next date in the list (`await expect(page).toHaveURL(/date=/)` with the new ISO).
5. Click the first enabled `button.slot-choice`. It gets `aria-checked="true"`, and `number-flow-react` (the custom element tag) is visible inside the live order summary.
6. Go to `bookingUrl('pickleball', nextWeekday())`. `getByRole('radiogroup', { name: 'Court' })` holds 2 radios, and clicking `Court 2` checks it.

**Verify**: the spec fails on 1–3 and 5–6.

### Step 2: Facility, court and date as radio groups

- **Facility.** Wrap the row in `<RadioGroup aria-label="Facility" value={group} onValueChange={(v) => changeGroup(v as FacilityGroup)} className="facility-choice-row">`. Each button becomes `<Radio.Root value={g} disabled={!available} nativeButton render={<button type="button" />} className="facility-choice">`, with the same children. The check icon goes inside `<Radio.Indicator>`.
- **Court.** `<RadioGroup aria-label="Court" value={court?.id} onValueChange={(v) => setCourtId(v as string)}>`, holding `Radio.Root` buttons with `className="court-choice"`. Drop every Tailwind class on these buttons. Style `.court-choice` with tokens and `[data-checked]`, with no `transition-all` and no translate.
- **Date.** `<RadioGroup aria-label="Date" value={dateIso} onValueChange={(v) => changeDate(v as string)} className="date-row p-2">` inside the existing `<Sparks>`, holding `Radio.Root` buttons with `className="date-tile"`.
- **CSS.** `.facility-choice--selected` becomes `.facility-choice[data-checked]`, and `.date-tile--selected` becomes `.date-tile[data-checked]`. `:disabled` stays as is.

**Verify**: spec items 1, 2, 4 and 6 pass. `npx tsc --noEmit` exits 0.

### Step 3: Time blocks as a checkbox group

`<CheckboxGroup aria-label="Time blocks" value={currentPicks} onValueChange={(v) => setPicksFor(court.id, v)} className="slot-stack">` inside the existing `<Sparks>`. Add a small helper next to `toggleSlot`:

```ts
const setPicksFor = (facilityId: string, picks: string[]) => setSelections((prev) => ({ ...prev, [facilityId]: picks }));
```

Keep `toggleSlot` only if something else still uses it; otherwise delete it.

Each slot becomes `<Checkbox.Root value={start} disabled={!open} nativeButton render={<button type="button" />} className="slot-choice">`, with the same children. The `span.slot-radio` holds `<Checkbox.Indicator><Check .../></Checkbox.Indicator>`.

CSS: `.slot-choice--selected` becomes `.slot-choice[data-checked]`, and `.slot-choice--locked` becomes `.slot-choice[data-disabled]`.

**Verify**: spec item 3 passes. `npx playwright test tests/e2e/booking.spec.ts tests/e2e/admin.spec.ts` passes; this proves the `button.slot-choice` and `disabled` contracts still hold.

### Step 4: NumberFlow on the live total only

1. Run `npm i @number-flow/react`.
2. Give `OrderSummary` a prop `animated?: boolean`. When it is `true`, render the "Total due" value as `<NumberFlow value={quote.total} format={{ style: "currency", currency: "PHP", minimumFractionDigits: 2 }} locales="en-US" />`. Otherwise keep `{formatPhp(quote.total)}`.
3. Pass `animated` only from the live summary (the `readyToReview` block), never from the `.request-success` receipt. The receipt text is asserted by `booking.spec.ts:20`.

**Verify**: spec item 5 passes. `booking.spec.ts` still passes, with `₱180.00` in the receipt. Under reduced motion NumberFlow does not animate; that is its own default, so no code is needed.

### Step 5: Regression and commit

**Verify**: `npm run test:e2e` passes, including the readability spec. `tsc` and `lint` exit 0.

Commit: `refactor(booking): Base UI radio/checkbox controls and NumberFlow total`

## Done criteria

- [ ] controls, booking, admin and readability specs pass
- [ ] `grep -n "facility-choice--selected\|date-tile--selected\|slot-choice--selected\|slot-choice--locked\|transition-all" src/app/booking/booking-flow.tsx src/app/globals.css` returns nothing
- [ ] `@number-flow/react` appears in `package.json`

## STOP conditions

- Arrow-key navigation in the Date group causes a navigation storm: several `router.replace` calls, repeated "picks cleared" toasts, or console errors. Report it. Do not debounce or rewrite `changeDate` without asking.
- `nativeButton render={<button />}` does not produce a `<button>` with the native `disabled` attribute. The test contracts depend on it.
- The `CheckboxGroup` `value` type is not `string[]`. Read the `.d.ts` and report.

## Maintenance notes

- New selectable controls on this page use Base UI groups, not `<button>` with a selected class.
- Style state with `[data-checked]` and `[data-disabled]`.
- The receipt total stays plain text on purpose (tests and screenshots).
