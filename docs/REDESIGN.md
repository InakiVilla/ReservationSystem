# Redesign: USP Reservations overhaul

Branch: `feat/usp-reservations-overhaul`

## Summary

The public pages were rebuilt around one cool neutral palette, a readable type scale and fewer, purposeful decorations. The court-poster identity (court blue, marigold, Fredoka headlines, ink outlines) is kept.

## What changed

**Design system**
- Cool neutral page surface, court blue and marigold tokens, ink for outlines and the single hard shadow.
- Figtree for the interface, Fredoka for display, Space Mono for times, codes and prices.
- Type floor: nothing under 14px, paragraphs at 16px or more, no uppercase or tracked labels.

**Home**
- Hero: the headline drops in one piece; the four sticker images are static.
- Facility cards lead with a real photograph. Cards no longer tilt, fade in or use sticker art.
- "Good to know" strip plus a page-wide ball dock. Balls are real photos that can be grabbed and thrown anywhere on the page. Reduced motion shows a static row.

**Booking**
- One headline; photo thumbnails instead of sticker art; plain counts ("2 blocks").
- Facility, court, date and time choices are Base UI radio and checkbox groups, so screen readers and arrow keys work.
- Live order total animates with NumberFlow.

**Account and navigation**
- Account menu is a Base UI Menu (keyboard, Escape, focus return).
- Mobile menu is a Vaul drawer.

**Cancelling**
- Cancel uses a Base UI AlertDialog instead of `window.confirm`.

**Assets**
- Stickers and logo re-encoded as small WebP; real ball and soccer-field photos added with credits on `/credits`.

**Removed**
- `GravityTrail`, `StickerHeading`, `FacilityFan`, `BallPile`, `StickerPeel` (WebGL peel dropped at owner's request) and the old card tilt CSS.

## Dependencies added

- `vaul`
- `@number-flow/react`

## Verification

| Check | Result |
|---|---|
| Lint | 0 errors, 4 warnings |
| Typecheck | pass |
| Unit (Vitest) | 76 passed |
| E2E (Playwright) | 18 passed, 1 failing, 1 not run |
| Build | pass |
| impeccable detect | 0 anti-patterns, 1 advisory (marigold on court blue, 2.9:1) |

Full record and screenshots: [verification-2026-11.md](verification-2026-11.md).

## Known issues

- **Admin e2e failing on cloud data.** "An admin approves a request" times out because an approved reservation (`USP-1123-057`, Mon 23 Nov, 9–11 PM) occupies the slot the test books. Cancel it or change the test date, then re-run. The check-in test after it does not run and skips after Manila hours.
- Football card shows "Schedule pending" twice (status chip and rate line).
- Hero headline marigold on court blue is below WCAG contrast for body text; it is display text, kept by the owner's choice.
- Account menu item bypasses the page-wipe transition.
- Admin desk copy and type are not yet on the new scale (deferred).

## Test notes

- Readability guard: `tests/e2e/readability.spec.ts`.
- Screenshots: `SHOTS=1 npx playwright test tests/e2e/screenshots.spec.ts`.
- Ball physics is unit-tested in `tests/unit/ball-world.test.ts`.
