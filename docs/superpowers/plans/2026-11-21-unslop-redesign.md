# Unslop Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Keep the court-poster identity but remove what the impeccable, unslop and taste audits flagged, fix the homepage lag and the headline seams, bring back the sticker peel-on intro, put real photos on every card, and replace the sticker "balls" with real ball photos that can be thrown anywhere on the page.

**Architecture:** Most work is in `src/app/globals.css` and the home and booking views. Heavy motion components that the audit flagged (`GravityTrail`, `StickerHeading`, `FacilityFan`) are deleted. The footer `BallPile` is replaced by a page-wide `BallLayer` whose physics lives in a pure module (`src/lib/ball-world.ts`) so it can be unit tested in Node. Art is re-encoded once by a script, and every consumer imports the small WebP files.

**Tech Stack:** Next.js 16.3 (read `node_modules/next/dist/docs/` before touching Next APIs, per `AGENTS.md`), React 19, GSAP 3.15 + SplitText, matter-js 0.20, Lenis, Vitest 5, Playwright 1.65, sharp (new dev dependency).

**Spec:** `docs/design-audit-2026-11-21.md` (findings, plus the user's decisions at the top).

## Global Constraints

- Stickers (`facilityArt`) appear only in the hero. No other file may import `@/lib/facility-art`'s `facilityArt` except `home-view.tsx` for `HeroStickers`.
- Palette: hero ground `--court: #3b5bdb` (white on it is 5.7:1). Court blue as text uses `--court-ink: #2c47b8`. Marigold `--marigold: #f5a93b` is the accent, used for the primary action, the selected state and the word "COURT" in the hero only.
- Neutrals (cool "ink" ramp, replaces cream `#fffbf2`): page `#f5f7fa`, card `#ffffff`, raised `#eceff4`, text primary `#111827`, secondary `#4b5565`, muted `#6b7487`, hairline `rgba(17,24,39,.10)`, ink outline `#17171a`.
- Fonts: Fredoka stays for display headings only (weight 600). Figtree replaces Plus Jakarta Sans for all interface text. Space Mono stays for times, codes and prices only.
- Type floor: reading text 16px (body 17px), labels and meta 14px, nothing visible under 13px. No `text-transform: uppercase` with letter spacing on labels. Sentence case. Headings and buttons end without a period.
- Depth: the hard ink offset shadow (`3px 3px 0 #17171a`) is allowed only on the primary button and the facility cards. Everything else uses a hairline border, radius 8 to 10 for controls, 16 for cards.
- Motion: one curve `cubic-bezier(0.22, 1, 0.36, 1)`. No tilt, no `hover:scale` above 1.03, no elastic or `back.out` easing outside the hero headline, no fade-in on scroll for cards or sections. Card hover: lift 2px and photo zoom 1.03.
- Reduced motion: everything visible and static, no WebGL, no physics.
- Credits: every downloaded photo gets a row on `/credits` with author, source URL and license.

## Review Focus

1. **Booking on a date with only one or zero open blocks:** the time list (or its empty message) sits right under the dates, never a screen below. Tested in Task 1.
2. **Hero on a touch phone or with reduced motion:** the four plain sticker images are visible, no WebGL starts, and the headline is plain text. Tested in Task 5.
3. **Resizing or rotating the window while balls are in the air:** no ball ends up outside the viewport walls or below the dock. Tested in Task 7 (`resize` unit test).
4. **Scrolling while balls rest in the dock:** resting balls move with the page and stay in the dock. Tested in Task 7 (`scrollBy` unit test).
5. **Facility with no photo or no bookable schedule (football):** the card still shows a real photo and a clear "Ask facility staff" state instead of a reserve button. Tested in Task 6.

---

### Task 1: Lock in the booking time-step fix

The fix (removing `h-full` from the `ClickSpark` root in `src/components/ClickSpark.tsx`) is already in the working tree. This task adds the regression test and commits it.

**Files:**
- Modify: `src/components/ClickSpark.tsx:469` (already changed)
- Test: `tests/e2e/booking.spec.ts`

**Interfaces:**
- Consumes: `login`, `USERS`, `bookingUrl`, `nextWeekday` from `tests/e2e/helpers.ts`

- [ ] **Step 1: Add the test `the time list sits right under the dates`**

```ts
test('the time list sits right under the dates', async ({ page }) => {
  await login(page, USERS.student)
  await page.goto(bookingUrl('basketball', nextWeekday()))
  const dates = await page.locator('.date-row').boundingBox()
  const firstSlot = await page.locator('.slot-stack').boundingBox()
  expect(firstSlot!.y - (dates!.y + dates!.height)).toBeLessThan(200)
})
```

- [ ] **Step 2: Prove it guards the bug.** Temporarily put `h-full` back in `ClickSpark.tsx`, run `npx playwright test tests/e2e/booking.spec.ts -g "right under"`, expect FAIL. Remove `h-full` again, expect PASS.

- [ ] **Step 3: Commit**

```bash
git add src/components/ClickSpark.tsx tests/e2e/booking.spec.ts
git commit -m "fix(booking): time list no longer pushed a screen below the dates"
```

---

### Task 2: Shrink the art

**Files:**
- Create: `scripts/optimize-art.mjs`
- Create: `src/assets/web/{basketball,volleyball,pickleball,football}-sticker.webp`, `src/assets/web/logo.webp`
- Modify: `src/lib/facility-art.ts`, `src/components/BrandHeader.tsx:7`, `package.json` (devDependency `sharp`, script `"art": "node scripts/optimize-art.mjs"`)
- Test: `tests/unit/art-weight.test.ts`

**Interfaces:**
- Produces: `facilityArt` keeps its type `Record<FacilityGroup, StaticImageData>`, now pointing at the WebP files.

- [ ] **Step 1: Write `tests/unit/art-weight.test.ts`**

```ts
import { statSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

describe('web art', () => {
  const dir = join(__dirname, '../../src/assets/web')
  it('has the four stickers and the logo', () => {
    expect(readdirSync(dir).sort()).toEqual(
      ['basketball-sticker.webp', 'football-sticker.webp', 'logo.webp', 'pickleball-sticker.webp', 'volleyball-sticker.webp'])
  })
  it('keeps every file under 150 KB', () => {
    for (const f of readdirSync(dir)) expect(statSync(join(dir, f)).size).toBeLessThan(150 * 1024)
  })
})
```

- [ ] **Step 2: Run `npx vitest run tests/unit/art-weight.test.ts`.** Expected: FAIL, folder missing.
- [ ] **Step 3: `npm i -D sharp`, then write `scripts/optimize-art.mjs`.** It reads `src/assets/processed/*.png`, writes WebP at quality 82: stickers resized to 720px wide, logo to 128px. Run `npm run art`.
- [ ] **Step 4: Point `facility-art.ts` and `BrandHeader.tsx` at `src/assets/web/*.webp`.** Delete the `*_original_*.png` files in `src/assets/` only if nothing imports them (`grep -r _original_ src`).
- [ ] **Step 5: Run the test.** Expected: PASS. Run `npx tsc --noEmit`. Expected: no errors.
- [ ] **Step 6: Commit** `perf(art): re-encode stickers and logo as small webp`.

---

### Task 3: Source real photos

User approved downloading free-license images. Use Pexels, Unsplash or Wikimedia Commons only. Save each download into its own new folder under the scratchpad first, inspect it, then process it into the project.

**Files:**
- Create: `scripts/cut-balls.mjs`
- Create: `public/balls/{basketball,volleyball,pickleball,soccer}.webp` (512x512, transparent outside a circle)
- Create: `public/photos/soccer-field.jpg` (max 1600px wide, under 300 KB)
- Modify: `src/app/credits/page.tsx` (one row per new image), `src/lib/facility-art.ts` (`groupPhoto.football = "/photos/soccer-field.jpg"`)
- Test: `tests/unit/art-weight.test.ts` (add a `describe('ball photos')`)

**Interfaces:**
- Produces: `export const ballPhotos: { label: "basketball" | "volleyball" | "pickleball" | "soccer"; src: string }[]` in `src/lib/facility-art.ts`, used by Task 7.

- [ ] **Step 1: Add tests.** `public/balls` holds exactly the four files above, each under 120 KB; `public/photos/soccer-field.jpg` exists and is under 300 KB.
- [ ] **Step 2: Run, expect FAIL.**
- [ ] **Step 3: Find images with `image_search`.** A ball must be photographed alone, close to head-on, sharp at 1000px or more, on a plain background. Record author, page URL and license for each.
- [ ] **Step 4: Write `scripts/cut-balls.mjs`.** Args: `<input> <output> <cx> <cy> <r>` in source pixels. It crops the square around the ball, applies a circular alpha mask with sharp, resizes to 512, writes WebP quality 85. Run it once per ball with hand-measured centers.
- [ ] **Step 5: Add `ballPhotos` and `groupPhoto.football`, and the credits rows.**
- [ ] **Step 6: Run tests, expect PASS. Look at each WebP in the Read tool:** the edge of the circle must sit on the ball's edge with no background ring.
- [ ] **Step 7: Commit** `feat(art): real ball photos and soccer field photo, credited`.

---

### Task 4: Tokens and type

**Files:**
- Modify: `src/app/layout.tsx` (swap `Plus_Jakarta_Sans` for `Figtree` as `--font-ui`), `src/app/globals.css`
- Test: `tests/e2e/readability.spec.ts`

**Interfaces:**
- Produces CSS custom properties used by every later task: `--court`, `--court-ink`, `--marigold`, `--page`, `--card`, `--raised`, `--text`, `--text-2`, `--text-3`, `--hairline`, `--ink`, `--ease`, `--shadow-ink: 3px 3px 0 #17171a`, `--font-ui`, `--font-display`, `--font-mono`.

- [ ] **Step 1: Write `tests/e2e/readability.spec.ts`.** For `/` and, logged in as `USERS.student`, `/booking`, `/passes`: walk every visible element with direct text and assert `fontSize >= 13`, assert body text in `p` is `>= 16`, and assert no element with direct text has `text-transform: uppercase` and `letter-spacing > 0.02em` unless it is inside `#hero-heading`.
- [ ] **Step 2: Run, expect FAIL** (12px labels everywhere). The hero serial and kickers are deleted later in Tasks 5 and 6; in this task just bring them up to the floor so the spec passes.
- [ ] **Step 3: Rewrite the `:root` block and the base rules** with the Global Constraints values. Replace every hard-coded `#fffbf2`, `#5b7fe8`, `#33469e`, `#615d56`-family grey with the tokens. Then go selector by selector and apply the type floor: labels 14px weight 500 sentence case, body 17px, card copy 16px, mono meta 14px. Remove the `letter-spacing: .1em+` rules on labels.
- [ ] **Step 4: Apply the depth rule.** Keep `--shadow-ink` only on `.ink-button`, `.header-cta` and `.facility-card`. Status chips, step numbers, filters, date tags and slot statuses become flat chips: `border: 1px solid var(--hairline); border-radius: 6px; background: var(--raised)`.
- [ ] **Step 5: Run the readability spec, expect PASS. Run `npx impeccable detect http://localhost:3000`.** Expected: no `low-contrast`, `overused-font` or `cream-palette` finding.
- [ ] **Step 6: Commit** `style: cool neutral ramp, Figtree, readable type floor, one shadow style`.

---

### Task 5: Hero opening

**Files:**
- Modify: `src/app/home-view.tsx` (hero section), `src/components/motion/HeroHeadline.tsx`, `src/components/motion/HeroStickers.tsx`, `src/app/globals.css` (hero rules)
- Test: `tests/e2e/hero.spec.ts`, `tests/e2e/motion.spec.ts`

**Interfaces:**
- Consumes: `facilityArt` (Task 2), tokens (Task 4)
- Produces: `HeroHeadline` dispatches `window.dispatchEvent(new Event("hero:headline-done"))` when its entrance ends; `HeroStickers` waits for it.

- [ ] **Step 1: Write `tests/e2e/hero.spec.ts`** (desktop, motion on): after 2500ms, `#hero-heading .hero-mask` count is 0; `.poster-line, .poster-star, .court-ring, .corner-arc, .halftone, .hero-serial` count is 0; the heading text is `BOOK YOUR COURT` with no trailing period; no console errors. Update `motion.spec.ts` to the new heading text.
- [ ] **Step 2: Run, expect FAIL.**
- [ ] **Step 3: Remove the filler markup and its CSS** (lines, stars, ring, arc, halftone, serial). The hero copy becomes 19px, the subhead max 36rem.
- [ ] **Step 4: Fix the seams in `HeroHeadline`.** Split with `type: "words,lines"` and `mask: "lines"`, so each word stays one text run and its outline never paints over a neighbour. Animate words: `yPercent: 105 → 0`, `rotate: 4 → 0`, stagger 0.08, `ease: "power4.out"`, duration 0.8. Set `font-kerning: normal` and keep it identical before and after `revert()` so nothing jumps at the end. Replace the five-way `text-shadow` outline with `-webkit-text-stroke: 3px var(--ink); paint-order: stroke fill;` plus one `text-shadow: 5px 5px 0 var(--ink)`. Dispatch `hero:headline-done` in `onComplete`.
- [ ] **Step 5: Bring back the peel-on in `HeroStickers`.** Pass `intro` (true). Start loading `StickerPeel` only after `hero:headline-done` (fallback timer 1200ms), then mount one sticker every 120ms so the four WebGL contexts never initialise in the same frame. The CSS `sticker-arrive` animation stays for the plain images on touch and reduced motion only (`@media (hover: none), (prefers-reduced-motion: reduce)`).
- [ ] **Step 6: Run both specs, expect PASS.** Check smoothness by hand in the browser pane (visible, not hidden): record a 3 s performance trace from load and confirm no long task over 200ms after first paint.
- [ ] **Step 7: Commit** `feat(hero): seamless headline drop, sticker peel-on back, filler removed`.

---

### Task 6: Facilities section and cards

**Files:**
- Modify: `src/app/home-view.tsx` (facilities section), `src/app/globals.css` (card rules)
- Delete: `src/components/motion/GravityTrail.tsx`, `src/components/motion/StickerHeading.tsx`, `src/components/motion/FacilityFan.tsx` and their CSS
- Test: `tests/e2e/cards.spec.ts`, `tests/e2e/motion.spec.ts`

**Interfaces:**
- Consumes: `groupPhoto` (now all four groups, Task 3), `CardSummary`, `openLabel`

- [ ] **Step 1: Write `tests/e2e/cards.spec.ts`.** Four `.facility-card`s; each has exactly one `img` and its `src` contains `/photos/`; no `img` inside `#facilities` has a `src` containing `sticker`; `.gravity-trail` and `.sticker-heading` counts are 0; each card's computed `transform` is `none` at rest; the football card shows "Ask facility staff" and no link to `/booking`.
- [ ] **Step 2: Run, expect FAIL.**
- [ ] **Step 3: Rebuild the intro.** Drop the "PLAY YOUR WAY" kicker, the sticker heading and the framed side photo. Heading "Choose your home court" in Fredoka, one 17px paragraph with the opening hours beside it.
- [ ] **Step 4: Rebuild the card.** Photo on top (4:3, `next/image`, always visible), status chip on the photo's lower left, then the type line (14px, secondary), name (Fredoka 28px), one 16px detail line, location with a 16px map-pin icon, and a footer with the price in mono and a text button "Reserve" (`.ink-button`, small) or the "Ask facility staff" note. Grid: 4 columns at 1180px and up, 2 at 680px, 1 below. Hover: `translateY(-2px)`, photo `scale(1.03)`, 160ms on `--ease`.
- [ ] **Step 5: Delete the three motion components and their CSS. Run `npx eslint` and `npx tsc --noEmit`.** Expected: clean.
- [ ] **Step 6: Run the specs, expect PASS.**
- [ ] **Step 7: Commit** `feat(home): photo-led facility cards; remove photo rain, sticker heading and card fan`.

---

### Task 7: Page-wide ball physics

**Files:**
- Create: `src/lib/ball-world.ts`, `src/components/motion/BallLayer.tsx`
- Modify: `src/app/home-view.tsx` (dock under "Good to know", footer without pile), `src/app/not-found.tsx`, `src/app/globals.css`
- Delete: `src/components/motion/BallPile.tsx`
- Test: `tests/unit/ball-world.test.ts`, `tests/e2e/motion.spec.ts`

**Interfaces:**
- Consumes: `ballPhotos` (Task 3)
- Produces:
  - `createBallWorld(opts: { width: number; height: number; dockTop: number; radius: number; count: number }): BallWorld`
  - `step(world: BallWorld, dtMs: number): void` (clamps `dtMs` to 32)
  - `scrollBy(world: BallWorld, dy: number): void` (moves every body and the dock floor by `-dy`)
  - `resize(world: BallWorld, width: number, height: number, dockTop: number): void` (rebuilds walls, pulls any body back inside)
  - `toss(world: BallWorld, index: number, vx: number, vy: number): void`
  - `isAtRest(world: BallWorld): boolean`
  - `positions(world: BallWorld): { x: number; y: number; angle: number }[]`
  - `BallWorld` holds the matter `Engine`, the bodies and the walls. World coordinates are viewport pixels. Left and right walls are the viewport edges, the ceiling is 600px above the viewport, the floor is the dock's top edge plus the dock height (balls rest inside the dock).
  - `<BallLayer dockId="ball-dock" />`: a `position: fixed; inset: 0; pointer-events: none` layer; each ball is a `button.ball` with `pointer-events: auto` and an `aria-label` like "Toss the basketball", showing its photo. It reads `#ball-dock`'s rect on scroll and resize.

- [ ] **Step 1: Write `tests/unit/ball-world.test.ts`.**
  - `balls settle in the dock`: world 1200x800, dockTop 600, radius 44, count 4; after 600 steps of 16ms, every `y` is between 600 and 600 + dock height, and `isAtRest` is true.
  - `scrollBy moves resting balls with the page`: after settling, `scrollBy(world, 100)` lowers every `y` by 100 (within 0.5px).
  - `a toss never leaves the viewport walls`: `toss(world, 0, 40, -30)`, step 300 times, every `x` stays within `[radius, width - radius]`.
  - `resize pulls balls back inside`: settle at width 1200, `resize(world, 500, 800, 600)`, step 60 times, every `x <= 500 - radius`.
- [ ] **Step 2: Run, expect FAIL** (module missing).
- [ ] **Step 3: Implement `src/lib/ball-world.ts`** with matter-js: `restitution 0.6`, `friction 0.05`, `frictionAir 0.01`, gravity `y: 1.2`, `enableSleeping: true`.
- [ ] **Step 4: Run the unit tests, expect PASS.**
- [ ] **Step 5: Build `BallLayer`.** Drive `step` from `gsap.ticker`; stop ticking when `isAtRest` and the dock is off-screen, start again on scroll into view, on grab, or on toss. Grab and throw with matter `MouseConstraint` on fine pointers; tap or Enter tosses on touch and keyboard. Under reduced motion render the four balls as a static row inside the dock, with no layer and no engine.
- [ ] **Step 6: Put `<div id="ball-dock">` (height 220px) directly under the "Good to know" strip,** remove the pile from the footer, and use `BallLayer` on the 404 page with its own dock. Delete `BallPile.tsx` and its CSS.
- [ ] **Step 7: Update `motion.spec.ts`:** four `.ball` buttons visible in the dock, each `img` `src` under `/balls/`. Add a desktop motion-on check: drag the first ball 300px up from the dock, release, and after 100ms its `transform` has changed; after 3 s it is back inside the dock's rect.
- [ ] **Step 8: Run all specs, expect PASS. Commit** `feat(motion): real balls that can be thrown anywhere on the page`.

---

### Task 8: Booking page cleanup

**Files:**
- Modify: `src/app/booking/booking-flow.tsx`, `src/app/globals.css` (booking rules)
- Test: `tests/e2e/booking.spec.ts`

**Interfaces:**
- Consumes: `groupPhoto` (Task 3), tokens (Task 4)

- [ ] **Step 1: Add the test `booking page has one headline and no stickers`.** Exactly one `h1`; no `h2` inside `.booking-aside`; no `img` on the page whose `src` contains `sticker`; the request bar reads `1 block` after picking one slot and `2 blocks` after two.
- [ ] **Step 2: Run, expect FAIL.**
- [ ] **Step 3: Apply.** Remove the aside's duplicate heading ("Your game starts here") and the `Sparkles` eyebrow. The intro keeps one `h1`, "Make your next move", without the period. Facility choices show a 48px rounded photo thumbnail from `groupPhoto` instead of a sticker. Labels become sentence case: "Step 4 · Ready for review" becomes "Ready for review". Replace `{totalBlocks} Slot(s)` with `1 block` / `N blocks`. The success heading becomes "Request sent. Staff will review it" (admin: "Confirmed. Your court is booked") without a trailing period.
- [ ] **Step 4: Run `npx playwright test tests/e2e/booking.spec.ts`, expect PASS** (the existing booking and hold test included).
- [ ] **Step 5: Commit** `feat(booking): one headline, photo thumbnails, plain labels`.

---

### Task 9: Whole-site check

- [ ] **Step 1:** `npm run lint`, `npx tsc --noEmit`, `npm test`, `npm run test:e2e`. Expected: all green.
- [ ] **Step 2:** `npx impeccable detect http://localhost:3000` and, signed in, against `/booking` and `/passes`. Expected: 0 anti-patterns. `hard-offset-shadow` advisories are allowed only on the primary button and the facility cards; mark those elements `data-impeccable-ignore="hard-offset-shadow"`.
- [ ] **Step 3:** Screenshots of `/`, `/booking`, `/passes` at 1440x900 and 390x844 with the browser pane visible. Walk them against the unslop checklist in the skill and the taste checklist summary in the audit. Fix what fails in the task that owns it.
- [ ] **Step 4:** Update the `README.md` motion section (stickers only in the hero, `BallLayer`, deleted components) and commit `docs: motion and art after the unslop pass`.
