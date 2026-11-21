# Plan 008: The booking page has one headline, photo thumbnails instead of stickers, and plain labels

> **Executor instructions**: Follow this plan step by step. Run every
> verification command and confirm the expected result before moving to the
> next step. If anything in the "STOP conditions" section occurs, stop and
> report. Do not improvise. When done, update the status row for this plan
> in `plans/README.md`, unless a reviewer dispatched you and told you they
> maintain the index.
>
> **Drift check (run first)**: `git diff --stat f6f0f9c..HEAD -- src/app/booking/booking-flow.tsx`
> Expected: copy casing and `var(--font-ui)` edits from Plan 004 only. Anything else: STOP.

## Status

- **Priority**: P2
- **Effort**: S
- **Risk**: LOW
- **Depends on**: plans/003-*.md (`groupPhoto.football`), plans/004-*.md
- **Category**: direction
- **Planned at**: commit `f6f0f9c`, 2026-11-21

## Why this matters

The booking page stacks two headlines: "Make your next move." in the intro, then "Your game starts here." in the side panel. It also shows sticker art on the facility buttons, which is part of the "stickers reused too much" complaint. Its request bar reads `1 Slot(s)`. After this plan, it has one clear headline, real photo thumbnails, and plain counts.

## Current state

`src/app/booking/booking-flow.tsx` (line numbers as of `f6f0f9c`; Plan 004 changed casing only):

- 11: `import { facilityArt } from "@/lib/facility-art";`
- 4: `import { ..., Sparkles } from "lucide-react";`
- 217: `<p className="eyebrow"><Sparkles size={15} /> RESERVATION REQUEST</p>`
- 218: `<h1>Make your<br /><span>next move.</span></h1>`
- 224–225: `<p className="eyebrow eyebrow--light">MAKE A REQUEST</p>` and `<h2 id="booking-heading">Your game<br />starts <em>here.</em></h2>`
- 222: `<section className="booking-section booking-section--page" aria-labelledby="booking-heading">`. It references the `h2` id.
- 239: `<p className="eyebrow">{receipt.code}</p>`. **Keep this element and class.** `tests/e2e/helpers.ts:38` and `tests/e2e/admin.spec.ts:47` read the code from `.request-success .eyebrow`.
- 240: `<h3>{role === "admin" ? "Confirmed. Your court is booked." : "Nice move. Waiting for staff review."}</h3>`
- 266: `<img src={facilityArt[g].src} alt="" />` inside `button.facility-choice`
- 369–371:

  ```tsx
  <span>STEP 04 · READY FOR REVIEW</span>
  <strong ...>{court?.name} · {chosenDate.day} {chosenDate.date} · {totalBlocks} Slot(s)</strong>
  ```

  Plan 004 may have changed the first line's casing.

`groupPhoto` (from `src/lib/facility-art.ts`) is `Record<FacilityGroup, string>` after Plan 003.

## Commands you will need

| Purpose | Command | Expected |
|---|---|---|
| Booking e2e | `npx playwright test tests/e2e/booking.spec.ts` | all passed |
| Admin e2e | `npx playwright test tests/e2e/admin.spec.ts` | all passed |
| Typecheck / lint | `npx tsc --noEmit`, `npm run lint` | exit 0 |

## Scope

**In scope**:
- `src/app/booking/booking-flow.tsx`
- `src/app/globals.css`: `.facility-choice img` and `.booking-aside` rules only
- `tests/e2e/booking.spec.ts`: add a test

**Out of scope**:
- `src/app/booking/page.tsx`, `actions.ts` and pricing. Behaviour must not change.
- `tests/e2e/helpers.ts`

## Steps

### Step 1: Add a failing test

Add a test to `tests/e2e/booking.spec.ts`. Log in as `USERS.student` and open `bookingUrl('basketball', nextWeekday())`. Then:

- `page.locator('h1')` has count `1` and text `Make your next move`.
- `.booking-aside h2` has count `0`.
- No `img` on the page has a `decodeURIComponent(src)` containing `sticker`. Exclude the header logo: `.brand-mark` uses `logo.webp`, which does not match.
- Click the first enabled `button.slot-choice`. `.request-bar` contains the text `1 block`.
- If a second enabled slot exists, click it too and expect `2 blocks`.

**Verify**: the test fails.

### Step 2: Apply the changes

1. Line 217: remove `<Sparkles .../>` and the eyebrow paragraph. Remove `Sparkles` from the import.
2. Line 218: change the heading to `Make your<br /><span>next move</span>` (no period).
3. Lines 224–225: delete the aside's eyebrow and `h2`. Change the section's `aria-labelledby` to point at a new `id="booking-heading"` on the intro `h1`.
4. Line 266: replace the sticker `img` with `<Image src={groupPhoto[g]} alt="" width={48} height={48} sizes="48px" className="facility-choice__thumb" />` (`import Image from "next/image"`). The source photos are 145 KB to 1 MB, so `next/image` must resize them. CSS: `object-fit: cover`, `border-radius: 8px`, no drop-shadow filter. Remove the `facilityArt` import.
5. Line 369: the label text is exactly `Ready for review`. Plan 004 already sentence-cased it; drop any leftover `Step 4 · ` prefix. Line 371: replace `{totalBlocks} Slot(s)` with `{totalBlocks} {totalBlocks === 1 ? "block" : "blocks"}`.
6. Line 240: change the copy to `"Confirmed. Your court is booked"` for admin and `"Request sent. Staff will review it"` otherwise. Keep line 239 unchanged.

**Verify**: `npx playwright test tests/e2e/booking.spec.ts tests/e2e/admin.spec.ts` gives all passed. `tsc` and `lint` exit 0.

### Step 3: Commit

`feat(booking): one headline, photo thumbnails, plain labels`

## Done criteria

- [ ] booking, admin and readability e2e pass
- [ ] `grep -n "facilityArt\|Sparkles\|Slot(s)" src/app/booking/booking-flow.tsx` returns nothing
- [ ] `grep -n 'className="eyebrow">{receipt.code}' src/app/booking/booking-flow.tsx` returns 1 line

## STOP conditions

- `tests/e2e/helpers.ts` `bookBlock` fails to read the reservation code. That means `.request-success .eyebrow` was changed by mistake: restore it, and STOP if restoring does not fix it.
- The new thumbnail breaks the `.facility-choice` grid (`47px 1fr auto` columns) so that the facility name wraps under the image. Report it with a screenshot.

## Maintenance notes

`.request-success .eyebrow` is a test contract. Renaming it requires updating `tests/e2e/helpers.ts:38` and `admin.spec.ts:47` in the same change.
