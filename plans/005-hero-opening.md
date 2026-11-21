# Plan 005: The hero opens smoothly: a seamless headline drop, then the stickers peel on

> **Executor instructions**: Follow this plan step by step. Run every
> verification command and confirm the expected result before moving to the
> next step. If anything in the "STOP conditions" section occurs, stop and
> report. Do not improvise. When done, update the status row for this plan
> in `plans/README.md`, unless a reviewer dispatched you and told you they
> maintain the index.
>
> **Drift check (run first)**: `git diff --stat f6f0f9c..HEAD -- src/components/motion/HeroHeadline.tsx src/components/motion/HeroStickers.tsx src/components/StickerPeel.tsx tests/e2e/motion.spec.ts`
> Expected: no changes. Plan 002 only changed `facility-art.ts` imports. Plan 004 changed `globals.css` and the hero copy casing in `home-view.tsx`; that is expected.

## Status

- **Priority**: P1
- **Effort**: M
- **Risk**: MED (animation and WebGL timing)
- **Depends on**: plans/002-*.md, plans/004-*.md
- **Category**: perf + direction
- **Planned at**: commit `f6f0f9c`, 2026-11-21

## Why this matters

The owner reported three problems with the landing animation:

1. It lags.
2. The headline letters "do not seamlessly fit together".
3. The stickers' opening animation disappeared.

The causes, in the same order:

1. Four WebGL sticker contexts start in the same frames as the headline drop.
2. GSAP `SplitText` masks every character separately. The heading's thick outline is a five-way `text-shadow`, so each character's outline paints over its neighbour. When the split reverts at the end, the glyphs jump back to normal kerning.
3. `StickerPeel` is mounted with `intro={false}`, and the plain stickers are hidden 350ms after mount.

Decorative filler (lines, stars, rings, halftone, a serial caption) was also flagged by the unslop audit.

## Current state

`src/components/motion/HeroHeadline.tsx` (56 lines). Key parts:

```tsx
const LABEL = "Book your court.";
...
const split = SplitText.create(ref.current!, {
  type: "chars,words", mask: "chars", maskClass: "hero-mask",
  onSplit(self) {
    ref.current?.setAttribute("aria-label", LABEL);
    gsap.from(self.chars.filter((char) => (char as HTMLElement).closest("em")), { color: "#f5a93b", stagger: 0.03, duration: 0.7, delay: 0.25 });
    return gsap.from(self.chars, { yPercent: 110, scale: 0.6, rotate: () => gsap.utils.random(-12, 12), stagger: 0.03, ease: "back.out(2)", duration: 0.7, onComplete: () => self.revert() });
  },
});
...
return (<h1 id={id} ref={ref} aria-label={LABEL}>BOOK<br /><em>YOUR</em> COURT.</h1>);
```

Colour today: the `h1` is marigold and `em` ("YOUR") is white. **Keep that colouring**: "BOOK" and "COURT" stay marigold, and "YOUR" stays white.

The `globals.css` hero rules (search for `.hero-poster h1`) set the outline with `text-shadow: 5px 5px 0 #17171a, -2px -2px 0 #17171a, 2px -2px 0 #17171a, -2px 2px 0 #17171a` (Plan 004 may have changed `#17171a` to `var(--ink)`).

`src/components/motion/HeroStickers.tsx` (109 lines):

- Renders four plain `<img class="hero-sticker ...">`.
- Inside `mm.add(\`${MOTION_OK} and (hover: hover) and (pointer: fine)\`)`, it checks for WebGL2, dynamically imports `StickerPeel`, and measures each img (`img.offsetParent`, `offsetLeft` and so on, so the imgs must be laid out, not `display:none`).
- It then mounts four `<StickerPeel ... intro={false} .../>` at once and, 350ms later, adds `hero-sticker--swapped` (`visibility: hidden`) to the imgs.

`src/components/StickerPeel.tsx:384` defaults `intro = true`. Around line 553 it sets `intro: settingsRef.current.intro && !reduce ? 0 : 1`. When `intro < 1`, the sticker starts lifted and peeled, and settles over about 1.1s (line 875: `state.intro + dt / 1.1`).

The hero markup in `src/app/home-view.tsx:24-42` includes filler:

```tsx
<div className="poster-line poster-line--three" /><div className="poster-line poster-line--four" />
<div className="poster-star poster-star--one">✦</div><div className="poster-star poster-star--two">✦</div>
<div className="court-ring" aria-hidden="true" /><div className="corner-arc" aria-hidden="true" /><div className="halftone" aria-hidden="true" />
...
<p className="hero-serial">USP · EST. 2026<br />CAMPUS PLAYBOOK</p>
```

`MOTION_OK` and `gsap` come from `src/components/motion/gsap.ts`.

`tests/e2e/motion.spec.ts` runs with reduced motion on a phone (file-level `test.use`). Lines 15–16 assert the old text, including its period:

```ts
await expect(page.locator('#hero-heading')).toHaveText(/BOOK\s*YOUR COURT\./)
await expect(page.getByRole('heading', { name: 'Book your court.' })).toBeVisible()
```

## Commands you will need

| Purpose | Command | Expected |
|---|---|---|
| Hero spec | `npx playwright test tests/e2e/hero.spec.ts` | all passed |
| Motion spec | `npx playwright test tests/e2e/motion.spec.ts` | 1 passed |
| Production server for perf | `npm run build` then `npx next start -p 3100` (background) | "Ready" on 3100 |
| Perf spec | `PERF_URL=http://localhost:3100 npx playwright test tests/e2e/perf.spec.ts` (PowerShell: `$env:PERF_URL='http://localhost:3100'; npx playwright test tests/e2e/perf.spec.ts`) | passed |
| Typecheck / lint | `npx tsc --noEmit`, `npm run lint` | exit 0 |

## Scope

**In scope**:
- `src/components/motion/HeroHeadline.tsx`
- `src/components/motion/HeroStickers.tsx`
- `src/app/home-view.tsx` (hero `<section>` only)
- `src/app/globals.css` (hero rules only: `.hero-poster*`, `.hero-sticker*`, `.hero-peel`, `.hero-mask`, `.poster-*`, `.court-ring`, `.corner-arc`, `.halftone`, `.hero-serial`, `.hero-copy`, `.hero-actions`)
- `tests/e2e/hero.spec.ts` (create), `tests/e2e/perf.spec.ts` (create), `tests/e2e/motion.spec.ts` (lines 15–16 only)

**Out of scope**:
- `src/components/StickerPeel.tsx` (vendored React Bits component; use its props only)
- Everything below the hero

## Steps

### Step 1: Record a perf baseline (before changing anything)

Create `tests/e2e/perf.spec.ts`:

- `test.skip(!process.env.PERF_URL)`, then `test.use({ baseURL: process.env.PERF_URL, viewport: { width: 1440, height: 900 } })`.
- Use `page.addInitScript` to install a `PerformanceObserver({ type: 'longtask', buffered: true })` that pushes each entry's `duration` to `window.__long`.
- Go to `/` and wait 4000ms.
- Read `window.__long` and compute `blocking = sum(max(0, d - 50))`.
- `console.log('blocking', blocking)`.
- Assert `blocking < Number(process.env.PERF_MAX ?? Infinity)`.

Build, start on 3100, and run it five times. Record the median as BASELINE in the plan's status row in `plans/README.md`.

**Verify**: five `blocking <n>` lines printed; BASELINE recorded.

### Step 2: Write the failing hero spec

Create `tests/e2e/hero.spec.ts` (desktop 1440x900, motion on):

1. Load `/` and wait for `window` to have received the `hero:headline-done` event. Install `addInitScript(() => addEventListener('hero:headline-done', () => (window.__done = true)))`, then `page.waitForFunction(() => window.__done, null, { timeout: 5000 })`.
2. `#hero-heading .hero-mask` has count `0`.
3. `#hero-heading` has text matching `/^BOOK\s*YOUR COURT$/`.
4. `.poster-line, .poster-star, .court-ring, .corner-arc, .halftone, .hero-serial` has count `0`.
5. No `console` errors (collect them as `motion.spec.ts` does).

Update `motion.spec.ts` lines 15–16 to `/BOOK\s*YOUR COURT$/` and `{ name: 'Book your court' }`.

**Verify**: hero spec fails on items 1, 3 and 4. The motion spec fails on line 15.

### Step 3: Remove filler, fix copy

- Delete the filler elements listed under "Current state" and their CSS rules.
- Set `LABEL = "Book your court"`, and change the markup to `BOOK<br /><em>YOUR</em> COURT`.
- Set the hero paragraph to 19px with `max-width: 36rem`.

**Verify**: hero spec items 3 and 4 pass.

### Step 4: Seamless headline

In `HeroHeadline.tsx`:

- Split with `type: "words,lines"`, `mask: "lines"` and `maskClass: "hero-mask"`. No char split.
- Animate `self.words` from `{ yPercent: 105, rotate: 4 }` with `stagger: 0.08`, `duration: 0.8` and `ease: "power4.out"`. No scale, no random rotation.
- Drop the char colour tween.
- `onComplete`: `self.revert()`, then `window.dispatchEvent(new Event("hero:headline-done"))`.
- Under reduced motion (outside the `MOTION_OK` branch), dispatch `hero:headline-done` once on mount.

In CSS, replace the five-way `text-shadow` outline on `.hero-poster h1` with:

```css
-webkit-text-stroke: 3px var(--ink);
paint-order: stroke fill;
text-shadow: 5px 5px 0 var(--ink);
```

Add `font-kerning: normal` so split and unsplit kerning match.

**Verify**: hero spec items 1 and 2 pass. Visually, in the Step 7 screenshot, no outline line crosses into a neighbouring letter.

### Step 5: Sticker peel-on after the headline

In `HeroStickers.tsx`, inside the existing `mm.add` branch after the WebGL2 check:

The plain sticker `<img>`s are server-rendered, and JS runs only after hydration. If JS hid them, they would paint, start their entrance, then vanish. So the hiding is done in CSS from the first paint, and JS only *reveals*:

1. **CSS.** Today `globals.css:68` gives `.hero-sticker` the `sticker-arrive` animation inside `@media (prefers-reduced-motion: no-preference)`. That animation keeps `fill-mode: both` and ends at `opacity: 1`, so it would override a plain `opacity: 0`. Replace that rule with:

   ```css
   @media (prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine) {
     .hero-sticker { opacity: 0; animation: none; }          /* waiting for the peel or a reveal */
   }
   @media (prefers-reduced-motion: no-preference) and ((hover: none) or (pointer: coarse)) {
     .hero-sticker { animation: sticker-arrive .6s var(--ease-out) both; }   /* touch: as today */
   }
   .hero-poster--plain .hero-sticker { opacity: 1; animation: sticker-arrive .6s var(--ease-out) both; }
   ```

   Keep the existing per-sticker `animation-delay` rules. Reduced motion matches neither media block, so the imgs are simply visible.
2. **No-JS fallback.** Inside the hero `<section>` in `home-view.tsx`, add `<noscript><style>{".hero-sticker{opacity:1!important;animation:none!important}"}</style></noscript>`.
3. **Reveal paths.** In `HeroStickers.tsx`, add class `hero-poster--plain` to `img.closest('.hero-poster')` when either of these happens:
   - (a) WebGL2 is missing
   - (b) the `StickerPeel` import fails

   Remove the class in cleanup.
4. **Peel path.** Wait for `hero:headline-done`, or a 2500ms fallback timer, whichever comes first. Then import `StickerPeel`, measure as today (the imgs are laid out, only transparent), and mount the stickers one at a time, 150ms apart: append to `placed` with `setTimeout`. Pass `intro` (true) instead of `intro={false}`.
5. Remove the `hero-sticker--swapped` class and its 350ms timer. They are no longer needed.
6. Cleanup clears the timers and the listener.

Keep the existing `.hero-mask { overflow: clip; overflow-clip-margin: 14px; }` rule. It is what lets the 3px stroke and 5px shadow extend past each line mask during the drop. If you change the stroke or shadow size, the margin must stay larger than both.

**Verify**: `npx playwright test tests/e2e/hero.spec.ts tests/e2e/motion.spec.ts` gives all passed. Add these to `hero.spec.ts`:

- **No flash.** In a test that blocks JS (`browser.newContext({ javaScriptEnabled: false })`), the four `.hero-sticker` imgs have computed `opacity` `1` (the noscript path). In the normal test, right after `page.goto` resolves and before `__done`, every `.hero-sticker` has computed `opacity` `0`.
- **Peel or reveal.** After `__done`, pick with `page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'))`:
  - WebGL2 present: wait for `.hero-peel` count `4` (timeout 5000ms).
  - No WebGL2: `.hero-poster--plain` exists and `expect.poll` sees each `.hero-sticker` reach computed `opacity` `1` (timeout 2000ms).

### Step 6: Perf check

Rebuild, restart on 3100, and run the perf spec five times with `PERF_MAX` set to `BASELINE * 0.5`. Use five runs in Step 1 as well, so both medians are of 5.

**Verify**: the median `blocking` is at most half of BASELINE. Record AFTER next to BASELINE in `plans/README.md`. If either set of 5 runs has a max/min ratio above 2, the machine is too noisy: close other apps and rerun once, then STOP if it is still noisy.

### Step 7: Screenshot and commit

Take a full-viewport screenshot of `/` at 1440x900, 3s after load, with the Playwright `page.screenshot` call in a scratch script or test, and attach it to your report.

Commit: `feat(hero): seamless headline drop, sticker peel-on back, filler removed`.

## Done criteria

- [ ] hero, motion and perf specs pass (perf at ≤ 50% of BASELINE)
- [ ] `npx playwright test tests/e2e/readability.spec.ts` still passes (from Plan 004)
- [ ] `grep -n "intro={false}" src` returns nothing
- [ ] `grep -nE "poster-line|poster-star|court-ring|corner-arc|halftone|hero-serial" src` returns nothing
- [ ] `tsc` and `lint` pass

## STOP conditions

- `SplitText` with `mask: "lines"` still visibly clips the outline at the line edges. Report it with a screenshot; do not switch to another library.
- `npm run build` fails because `next dev` is running. Next 16 keeps dev output in `.next/dev`, so the two should coexist. If they do not, stop the dev server for the perf steps; Playwright restarts it for the other specs.
- The perf target is not met after Step 5. Report the BASELINE and AFTER numbers; do not remove the stickers to hit it.
- `StickerPeel` ignores the `intro` prop when mounted after load.

## Maintenance notes

`hero:headline-done` is the hero's sequencing contract. Anything else that should wait for the headline, such as a future hero CTA animation, listens for it.
