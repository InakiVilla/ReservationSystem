# Verification record, 2026-11-21

Branch `feat/usp-reservations-overhaul`, after plans 001 to 008 and 010 to 012.

## Result

| Check | Result |
|---|---|
| `npm run lint` | 0 errors, 4 warnings (all pre-existing: `<img>` and unused vars in scratch files) |
| `npx tsc --noEmit` | pass |
| `npm test` (Vitest) | 76 passed |
| `npm run test:e2e` | **18 passed, 1 failed, 1 did not run** (see below) |
| `npm run build` | pass |
| `npx impeccable detect http://localhost:3000` | 0 anti-patterns, 1 advisory |
| Sticker containment (`grep -rln facilityArt src`) | exactly `src/app/home-view.tsx` and `src/lib/facility-art.ts` |

## The failing e2e test

`tests/e2e/admin.spec.ts` "an admin approves a request and the student gets a QR pass" fails, and the check-in test after it does not run (serial mode). The cause is data, not code: the cloud database holds an approved reservation `USP-1123-057` (Facility Admin, Basketball Court, Mon 23 Nov, 9:00 to 11:00 PM). The test books that exact slot as the student, finds it locked and times out. The test passed on this branch before that reservation appeared, and no test in the repo books as the admin. Cancel that reservation (or choose another date) and re-run. No data was modified by this work.

The check-in test also skips itself after hours in Manila (no open block left today).

## Detector advisory

`low-contrast 2.9:1 (need 3:1)`: the marigold hero headline on court blue. The owner kept this colour pair. It is display text over 100px.

## Output

```
## lint
C:\Users\Ethan Leones\Documents\Projects\ReservationSite\.superpowers\check-pass2.mjs
  2:8  warning  'QRCode' is defined but never used  @typescript-eslint/no-unused-vars

✖ 4 problems (0 errors, 4 warnings)

## tsc
npm notice run reservationsystem-app@0.1.0 npx
npm notice run tsc --noEmit
tsc exit=0
## unit

 Test Files  15 passed (15)
      Tests  76 passed (76)
   Start at  23:07:32
   Duration  487ms (import 47%, transform 20%, tests 19%, worker 14%, environment 1%)

## e2e
          - waiting 100ms
        165 × waiting for element to be visible, enabled and stable
            - element is not enabled
          - retrying click action
            - waiting 500ms
        - waiting for element to be visible, enabled and stable
       at helpers.ts:35
      33 | export async function bookBlock(page: Page, opts: { facility: string; date: string; time: string }) {
      34 |   await page.goto(bookingUrl(opts.facility, opts.date))
    > 35 |   await page.click(`button.slot-choice:has-text("${opts.time}")`)
         |              ^
      36 |   await page.click('button:has-text("Send request")')
      37 |   await page.waitForSelector('.request-success')
      38 |   return (await page.locator('.request-success .eyebrow').innerText()).trim()
        at bookBlock (C:\Users\Ethan Leones\Documents\Projects\ReservationSite\tests\e2e\helpers.ts:35:14)
        at C:\Users\Ethan Leones\Documents\Projects\ReservationSite\tests\e2e\admin.spec.ts:20:16
    Error Context: test-results\admin-an-admin-approves-a--1c53f--the-student-gets-a-QR-pass\error-context.md
    Error Context: test-results\admin-an-admin-approves-a--1c53f--the-student-gets-a-QR-pass\error-context.md
  1 failed
    tests\e2e\admin.spec.ts:19:1 › an admin approves a request and the student gets a QR pass ──────
  1 did not run
  18 passed (2.3m)
## build


ƒ Proxy (Middleware)

ƒ  (Dynamic)  server-rendered on demand

build exit=0

## impeccable

0 anti-patterns found.

── Advisory (not counted as failures) ──

http://localhost:3000
  [low-contrast] 2.9:1 (need 3:1) — text #f5a93b on #3b5bdb
    → Text does not meet WCAG AA contrast requirements (4.5:1 for body, 3:1 for large text). Increase the contrast between text and background.

1 advisory note. Suppress with --no-advisory.
```

## Screenshots

Captured with `SHOTS=1 npx playwright test tests/e2e/screenshots.spec.ts`.

| Page | 1440 wide | 390 wide |
|---|---|---|
| Home | ![home](verification-2026-11/home-1440.png) | ![home](verification-2026-11/home-390.png) |
| Booking | ![booking](verification-2026-11/booking-1440.png) | ![booking](verification-2026-11/booking-390.png) |
| Passes | ![passes](verification-2026-11/passes-1440.png) | ![passes](verification-2026-11/passes-390.png) |
| Credits | ![credits](verification-2026-11/credits-1440.png) | ![credits](verification-2026-11/credits-390.png) |

## Notes for the owner

- The Football card shows "Schedule pending" twice (status chip and rate line) next to "Ask facility staff". Worth trimming.
- Plan 005's WebGL sticker peel was removed at the owner's request; the hero stickers are static images.
- The account menu's "Account" item uses plain `next/link`, so it skips the page-wipe transition.
