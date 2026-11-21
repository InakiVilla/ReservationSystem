# Plan 007: Real balls rest under "Good to know" and can be thrown anywhere on the page

> **Executor instructions**: Follow this plan step by step. Run every
> verification command and confirm the expected result before moving to the
> next step. If anything in the "STOP conditions" section occurs, stop and
> report. Do not improvise. When done, update the status row for this plan
> in `plans/README.md`, unless a reviewer dispatched you and told you they
> maintain the index.
>
> **Drift check (run first)**: `git diff --stat f6f0f9c..HEAD -- src/components/motion/BallPile.tsx src/app/not-found.tsx tests/e2e/motion.spec.ts`
> Expected: `motion.spec.ts` changed only on lines 15–16 (Plan 005). Anything else: STOP.

## Status

- **Priority**: P2
- **Effort**: L
- **Risk**: MED (new interaction across the page)
- **Depends on**: plans/003-*.md (`ballPhotos`), plans/006-*.md (same file, `home-view.tsx`)
- **Category**: direction
- **Planned at**: commit `f6f0f9c`, 2026-11-21

## Why this matters

The owner wants two things. First, the "balls" below "Good to know" should be real ball photos instead of the sticker art. Second, they should be throwable anywhere on the page, not just inside the footer.

The decision on record: the balls rest in a dock right under the "Good to know" strip. A ball can be grabbed and thrown anywhere, bounces off the viewport's left and right edges, and settles back into the dock. There is one physics engine, and it is paused while nothing moves.

## Current state

- `src/components/motion/BallPile.tsx` (145 lines) is the model to learn from; this plan replaces it.
  - Engine: `Engine.create({ gravity: { x: 0, y: 1.2 } })`.
  - Bodies: `Bodies.circle(..., R=44, { restitution: 0.55, friction: 0.05, frictionAir: 0.012 })`.
  - It rebuilds the walls on `ResizeObserver`.
  - It drives updates from `gsap.ticker` (`Engine.update(engine, Math.min(deltaMs, 32))`).
  - Each body is synced to a DOM button with `translate3d(...) rotate(...rad)`.
  - It uses `MouseConstraint` bound to its own container element.
  - It renders `button.ball-pile__ball > img` from `facilityArt` (the stickers).
- Usage:
  - `src/app/home-view.tsx`: the footer is `<footer className="site-footer site-footer--pile"><BallPile /><div className="site-footer__row">...`.
  - `src/app/not-found.tsx:3,24`: `<div className="not-found-pile"><BallPile /></div>`.
- The "Good to know" strip is `<section className="rules-strip">` in `home-view.tsx`, directly before `</main>`. Each of its four children is a `motion.div` with `whileInView` fade-ins.
- `ballPhotos` (from Plan 003, `src/lib/facility-art.ts`) is `readonly { group, label, src }[]` with 4 entries: basketball, volleyball, pickleball and the soccer ball.
- Smooth scrolling uses Lenis (`src/components/motion/SmoothScroll.tsx`), which drives native scrolling, so `window.scrollY` and the window `scroll` event are accurate.
- The header is `position: sticky` with `z-index: 50`. The page-transition cover is `z-index: 9998`.
- `MOTION_OK`, `gsap` and `ScrollTrigger` are exported from `src/components/motion/gsap.ts`.
- `tests/e2e/motion.spec.ts` is a reduced-motion phone spec with a file-level `test.use`. Lines 30–33 assert `.ball-pile__ball` count 4 inside `.site-footer`.

## Design

**`src/lib/ball-world.ts`** is pure. It imports only `matter-js`, so Vitest can run it in Node. All coordinates are viewport pixels. Velocities are matter units (px per 16.67ms step).

```ts
export type BallWorld = { /* engine, balls: Body[], walls: Body[], grab: Constraint | null, size */ }
export function createBallWorld(o: { width: number; height: number; dockTop: number; dockHeight: number; radius: number; count: number }): BallWorld
export function step(w: BallWorld, dtMs: number): void            // Engine.update with min(dtMs, 32)
export function syncDock(w: BallWorld, dockTop: number): void      // the dock's top is now dockTop (viewport px): shift every ball by (dockTop - previous dockTop), then rebuild floor and walls
export function resize(w: BallWorld, width: number, height: number, dockTop: number): void  // new viewport size: rebuild floor, walls and ceiling; clamp balls inside x ∈ [r, width - r]
export function toss(w: BallWorld, index: number, vx: number, vy: number): void
export function grab(w: BallWorld, index: number, x: number, y: number): void   // Constraint pointA {x,y} → ball, stiffness 0.2
export function drag(w: BallWorld, x: number, y: number): void
export function release(w: BallWorld): void
export function isAtRest(w: BallWorld): boolean   // every ball has landed at least once AND no grab AND every ball speed < 0.15 and angularSpeed < 0.01
export function positions(w: BallWorld): { x: number; y: number; angle: number }[]
```

Construction details:

- Floor: a static rectangle whose top edge is `dockTop + dockHeight`.
- Walls: `x = -25` and `x = width + 25`, always spanning from the ceiling to the floor. `syncDock` and `resize` rebuild the walls, because the floor moves as the page scrolls.
- Ceiling: `y = -600`. It is fixed to the viewport and never moves with scrolling.
- `landed: boolean[]`, all false at creation. Set `landed[i] = true` the first time ball `i`'s bottom (`y + r`) reaches within 2px of the floor's top. `isAtRest` is false until every entry is true, so the freshly spawned balls (speed 0, still in the air) do not count as resting.
- Balls: `restitution 0.6`, `friction 0.05`, `frictionAir 0.01`, gravity `y: 1.2`.
- Spawn ball `i` at `x = width * (0.2 + 0.2 * i)`, `y = dockTop - 200 - i * 90`, so balls fall into the dock on load.
- Do NOT enable sleeping. `isAtRest` is velocity-based.

**`src/components/motion/BallLayer.tsx`** (client) takes `{ dockId: string }`:

- **Reduced motion** (`!matchMedia(MOTION_OK).matches`): render nothing. The dock shows a static row (below).
- **Otherwise**:
  - Render a portal into `document.body`: `div.ball-layer` with `position: fixed; inset: 0; pointer-events: none; z-index: 40`.
  - Inside it, four `button.ball` (`pointer-events: auto; touch-action: none; width/height 88px; border-radius: 50%`), each with `aria-label={\`Toss the ${label}\`}` and `<img src alt="" draggable={false}>`.
  - Create the world from `#${dockId}`'s `getBoundingClientRect()` (`top`, `height`) and `innerWidth`/`innerHeight`.
  - Read `#${dockId}.getBoundingClientRect().top` fresh, never from a cached scroll delta, in three places:
    - on every window `scroll` event, then call `syncDock(world, top)`
    - in a `ResizeObserver` on `document.body` (fonts, images and earlier layout changes move the dock after mount), then call `syncDock`
    - on window `resize`, then call `resize(...)`
  - Pointer: `pointerdown` on a ball does `setPointerCapture` and `grab`, `pointermove` calls `drag`, `pointerup` calls `release`.
    - A press under 250ms that moved less than 6px is a tap: `toss(i, random(-4, 4), -random(14, 20))`.
    - Keyboard Enter/Space (the button's `click` with `detail === 0`) also tosses.
  - Ticking: add a `gsap.ticker` callback that calls `step` and sets each button's `transform` from `positions`. Stop ticking when `isAtRest(world)` and the dock is not intersecting the viewport (`IntersectionObserver`). Start again on scroll, grab or toss.

**Dock**: `<div id="ball-dock" className="ball-dock" aria-label="Sports balls">`, `height: 220px`.

- Home: place it right after `section.rules-strip`, inside `<main>`.
- 404: replace `.not-found-pile`.
- In the dock, render a static fallback row of the four photos (`img`, 88px, `alt` = label). Hide it with CSS when the layer is active: the layer adds `ball-dock--live` to the dock.

## Commands you will need

| Purpose | Command | Expected |
|---|---|---|
| Unit | `npx vitest run tests/unit/ball-world.test.ts` | 6 passed |
| Balls e2e | `npx playwright test tests/e2e/balls.spec.ts` | all passed |
| Motion e2e | `npx playwright test tests/e2e/motion.spec.ts` | 1 passed |
| Typecheck / lint | `npx tsc --noEmit`, `npm run lint` | exit 0 |

## Scope

**In scope**:
- `src/lib/ball-world.ts` (create), `src/components/motion/BallLayer.tsx` (create)
- `src/app/home-view.tsx`: the rules strip, the dock and the footer
- `src/app/not-found.tsx`
- `src/app/globals.css`:
  - remove `.ball-pile*`, `.site-footer--pile*` and `.not-found-pile`
  - add `.ball-layer`, `.ball`, `.ball-dock*`
  - rules-strip fade removal only
- Delete `src/components/motion/BallPile.tsx`
- `tests/unit/ball-world.test.ts` and `tests/e2e/balls.spec.ts` (create)
- `tests/e2e/motion.spec.ts`, lines 30–33 only

**Out of scope**:
- The hero, the cards and the booking page.
- Collisions with page content. Balls collide only with each other, the walls, the ceiling and the dock floor.

## Steps

### Step 1: Unit tests (failing)

`tests/unit/ball-world.test.ts`. Base world: `{ width: 1200, height: 800, dockTop: 600, dockHeight: 220, radius: 44, count: 4 }`. `settle(w)` runs 600 calls of `step(w, 16)`.

1. `balls settle in the dock`: after `settle`, every `y` is in `[600, 820]` and `isAtRest(w)` is `true`.
2. `syncDock moves resting balls with the dock`: settle, record `y`s, `syncDock(w, 500)` (the dock moved up 100px), and each `y` is lower by 100 (`toBeCloseTo(y - 100, 0)`). Then 120 steps, and every `y` is in `[500, 720]`.
3. `a toss stays between the walls`: settle, `toss(w, 0, 40, -30)`, then on each of 300 steps every `x` is in `[44 - 1, 1200 - 44 + 1]`.
4. `resize pulls balls back inside`: settle, `resize(w, 500, 800, 600)`, 60 steps, every `x ≤ 500 - 44 + 1`.
5. `grab and drag move a ball toward the pointer`: settle, `grab(w, 0, x0, y0)` at ball 0's position, `drag(w, x0, y0 - 300)`, 60 steps, and ball 0's `y < y0 - 150`. The constraint is `Constraint.create({ pointA, bodyB, length: 0, stiffness: 0.2, damping: 0.1 })`. Then `release`, 600 steps, and `isAtRest` is `true` with ball 0 back in `[600, 820]`.
6. `not at rest before landing`: right after `createBallWorld`, `isAtRest(w)` is `false`.

**Verify**: 6 failed (module missing).

### Step 2: Implement `ball-world.ts`

**Verify**: `npx vitest run tests/unit/ball-world.test.ts` gives 6 passed. If test 1 needs more than 600 steps, STOP and report. Do not loosen the assertions.

### Step 3: `BallLayer`, the dock, and removing BallPile

Build `BallLayer` per the Design section. In `home-view.tsx`:

- Replace each `motion.div` in `.rules-strip` with a plain `div` and remove the `whileInView` props.
- Add the dock after the strip, and `<BallLayer dockId="ball-dock" />`.
- Remove `<BallPile />` and `site-footer--pile` from the footer.

In `not-found.tsx`, swap `BallPile` for its own dock (`id="ball-dock"`) and `BallLayer`. Delete `BallPile.tsx` and its CSS. Drop the `motion` import and the `const ease` in `home-view.tsx` if they are now unused (`npm run lint` flags them).

**Verify**: running `grep -rn "BallPile\|ball-pile" src tests` finds only `tests/e2e/motion.spec.ts:30-33`, which Step 4 fixes. `tsc` and `lint` exit 0.

### Step 4: E2E

Update `motion.spec.ts` lines 30–33: scroll `#ball-dock` into view, then expect 4 `#ball-dock img`, each visible and with `src` containing `/balls/`. These are plain `<img>` elements, not `next/image`.

Create `tests/e2e/balls.spec.ts` with its own `test.use({ viewport: { width: 1440, height: 900 } })` and motion on:

1. Go to `/`, call `page.locator('#ball-dock').scrollIntoViewIfNeeded()`, then `expect.poll` (timeout 5000ms) until all 4 `.ball` bounding boxes have their centre inside the dock's box.
2. Take the first `.ball`'s centre, then `mouse.move` there, `mouse.down`, `mouse.move` 300px up in 10 steps, and `mouse.up`.
3. `expect.poll` (timeout 1000ms): the first ball's `transform` differs from before.
4. `expect.poll` (timeout 6000ms): its centre is back inside the dock box.
5. Press `Tab` until `getByRole('button', { name: 'Toss the basketball' })` is focused, press `Enter`, and its `transform` changes within 1000ms.

**Verify**: both specs pass. Run `npm run test:e2e` as well.

### Step 5: Commit

`feat(motion): real balls that can be thrown anywhere on the page`

## Done criteria

- [ ] unit (6), balls, motion and readability specs pass
- [ ] `grep -rn "BallPile\|ball-pile\|facilityArt" src/components/motion src/app/not-found.tsx` returns nothing
- [ ] `grep -n "whileInView" src/app/home-view.tsx` returns nothing

## STOP conditions

- Matter.js `Constraint` dragging is too weak to lift a ball 150px in 60 steps at stiffness 0.2. Report the measured value; do not switch libraries.
- The layer's `z-index: 40` covers interactive page content so that it cannot be clicked. Only the 88px balls should catch the pointer.
- Lenis does not emit native `scroll` events in this setup (the e2e drag lands in the wrong place after scrolling).

## Maintenance notes

`ball-world.ts` is the place to tune the physics; `BallLayer` only syncs the DOM. If a page has no `#ball-dock`, `BallLayer` must render nothing, so check for null at mount.
