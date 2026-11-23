# 023: Pro Shop Wall redesign (whole site, with motion)

Status: IN PROGRESS. Phase 1 mockups built in `docs/design/pro-shop-wall/`, waiting for the owner to approve them
Direction contract: `.impeccable/surfaces/src-app-home-view-tsx.md`
Chosen on the decision page on 2026-11-22: Pro Shop Wall (over Admit One, Court Board, canon).

## The idea in one line

The color is the court. Each sport owns one saturated color taken from its real equipment. That color follows you from the home page into booking and onto your pass.

| Court | Field color | Cutout |
|---|---|---|
| House (hero, nav, neutral pages) | periwinkle `#6a94ea` | the four together |
| Basketball | leather orange `#e8622c` | `basketball-hero.webp` |
| Volleyball | cobalt `#2f45c9` | `volleyball-hero.webp` |
| Pickleball (3 courts) | optic lime `#b9d531` (navy text) | `paddle-hero.webp` |
| Football field | pitch green `#2f7a3d` | needs a real cutout (see Open items) |

Ink is navy `#14204a`. Gold `#f8c220` stays for the hero headline only. White is used only where people work: form fields, rows, the QR plate. Exact values get checked for contrast (AA) in Phase 2.

Type: Orbitron 900 for display (already in the hero). Archivo with its width axis for everything else: expanded for short labels and numbers, normal width for reading. Times and prices use tabular figures. Fredoka and Space Mono are removed.

## What stays

- The hero, exactly as built: periwinkle, gold "Book Your Court", fly-in cutouts, late header fade.
- Every behavior: booking rules, live updates, GCash option, pass QR, admin queue, calendar, block form, audit, check-in.
- GSAP + ScrollTrigger + Lenis (already installed and wired in `SmoothScroll.tsx`).

## What goes (each one is on the 2026 slop list)

- Thick black borders and hard offset shadows on cards and buttons (`--shadow-ink`, `border: 2px solid var(--ink)`).
- The equal 4-card court grid with a small label above each title.
- The "Good to know" strip: photo under an 88% marigold overlay, icon + text columns.
- Pill "status stickers", eyebrow labels, `01/02` step numbers in Space Mono.
- The two-tone "Welcome **back.**" headline.
- The decorative ball row (`BallDock` + `BallLayer`). The hero already owns the balls.
- The marigold page-transition cover (replaced by the destination court's color).
- Confetti on submit (replaced by the pass arriving, below).

## Page by page

### 1. Home (`/`) — Persuade

1. **Hero:** unchanged.
2. **The wall:** four panels edge to edge, about 90vh tall, one per court in its color. Each panel has:
   - the court name in Orbitron at the top;
   - place and rate in Archivo under it;
   - the cutout, large, bleeding off the panel edges;
   - at the bottom, a white action bar: "2 open tonight →" (live count from `summarizeForCards`), or "Ask facility staff" when not bookable.

   The whole panel is one link. On a phone the panels stack, each about 70vh.
3. **Hours, said plainly:** one short section on periwinkle with a real table: weekdays 7 to 11 PM in 2-hour blocks, and each facility's weekend hours from the hours data. No icons, no cards.
4. **Footer:** navy, with the name, a credits link and the year. No marquee, no giant fading logo.

### 2. Booking (`/booking?facility=…`) — Operate, drenched

- The whole page is the court's color. On desktop the left column is sticky and shows the big cutout, the court name and the rate. The right column is a white working sheet.
- The sheet has three steps, each a plain heading with no numbers: **Day** (7 big date numerals in a row), **Time** (2-hour blocks as full-width rows: "Open" or "Taken"; pickleball, with 3 courts per block, also shows "2 courts open" and "Last court"), **Pay** (GCash or pay at the desk, only when the court is paid). A sticky total and the "Send request" bar sit at the bottom of the sheet.
- Live updates: a block someone else just took gets a strike-through and a red flash that holds until you scroll past it. Rows never jump.

### 3. Pass (after submit, and `/passes/[id]`)

- The pass is a card in the court's color, with the cutout, the big start time, the day, the court, the place and the booking code.
- The QR code sits on a white plate. It shows only once staff approve (this rule already exists). Before approval the plate reads "Waiting for staff approval".
- Checked in: the pass shows a stamped "Checked in" with the time. Cancelled: the pass is greyed and struck through, with its reason.

### 4. My bookings (`/passes`) — Operate

- The next upcoming pass is shown full size at the top.
- Below it, the history as rows (not cards): a color stripe for the court, day and time, court, status in words, and a cancel action where allowed.

### 5. Sign in / sign up — Operate

- Periwinkle page with a single white form sheet. The four cutouts sit still and small at the page corners (no animation).
- One-color headline: "Sign in".

### 6. Admin desk (`/admin`) — Operate, restrained

- White and navy throughout. Court colors appear only as small row markers and as the block colors in the calendar, so staff can tell courts apart at a glance.
- Queue as a table, calendar as a grid, block form and audit as rows.
- No decoration, no motion beyond state changes.

### 7. Verify (`/verify/[token]`) — used at the door, on a phone

- The whole screen is the court color when the booking is valid, and red when it is not.
- One huge word ("Valid" or "Not approved"), then the name, court and time, and the "Check in" button.
- Readable at arm's length.

### 8. Header (all pages)

- Text on the page's own field color: logo left, then "Courts" and "My bookings", then account.
- No pill CTA.
- On the home page it keeps the late fade-in.

## Motion (the "with animations" part)

One grammar everywhere: `expo.out` / `power4.out`, nothing bounces, everything visible by default, and reduced motion turns all of it off.

1. **Panel to page (signature):** click a wall panel. It grows to fill the screen (GSAP Flip, with the View Transitions API where supported) and becomes that court's booking page. The cutout keeps its place and scale through the change.
2. **Wall entrance:** as the wall scrolls in, each cutout slides in from its own side and settles, staggered.
3. **Wall hover:** the hovered panel widens (flex-grow) and its cutout turns about 6° and lifts. The other panels narrow. On touch devices nothing grows, and a tap opens the panel.
4. **Scroll drift:** the cutouts drift slightly against the scroll (ScrollTrigger scrub, at most 40px).
5. **Page transitions:** the existing `PageTransition` cover wipes in the destination court's color instead of marigold.
6. **Booking:** choosing a day slides the time rows in from the right. A taken block strikes through with a held flash. The total counts up (NumberFlow is already used).
7. **Pass arrival:** after "Send request" the sheet slides away and the pass rises into place with its cutout dropping onto it once. No confetti.
8. **Check-in:** the "Checked in" stamp presses onto the pass.

## Phases

Each phase stops for the owner's OK.

1. **Mockups first (no app code):** full-page HTML mockups in `docs/design/pro-shop-wall/` of home (hero + wall + hours), booking, pass (pending and approved), my bookings and verify, at 1440 and 390 wide, with the panel-to-page motion working in the home mockup.
   - **Gate:** the owner approves the look before any app code changes.
2. **Tokens and type:** rewrite `globals.css` tokens (fields, ink, type scale, spacing). Swap the fonts in `layout.tsx`. Delete the slop styles listed above. Contrast check.
3. **Home wall + hours + footer:** delete `BallDock` and `BallLayer`. Live open counts on the wall. Motion items 2 to 5.
4. **Booking + pass:** drenched booking page, the sheet, live strike-through, pass states, motion items 1, 6 to 8.
5. **My bookings, auth, verify, header.**
6. **Admin restyle** (restrained).
7. **Verify and finish:**
   - update the Playwright specs that select old classes (`hero.spec`, `motion.spec`, `screenshots.spec`, and every spec using `.facility-card`, `.ink-button`, `.status-sticker`);
   - run the full e2e, unit and SQL suites;
   - run the impeccable detector and finish review;
   - write `DESIGN.md`.

## Open items for the owner

1. **Football cutout:** `soccer.webp` is lower quality than the other four. Send a clean football cutout like the others, or I keep the soccer ball for now.
2. **Astryx rule in CLAUDE.md/AGENTS.md:** it says to build with Astryx components and no `<div>`. The UI was reverted off Astryx, and the site is plain CSS plus GSAP. This plan continues in plain CSS + GSAP. Say if you want Astryx instead, because that changes Phases 2 to 6.
3. **Photo rights:** the ball cutouts are your files. Check that they are cleared for the live site, like the campus photos.

## Done when

- Every page above matches its approved mockup at 1440 and 390.
- No item from the "What goes" list is left.
- The impeccable detector reports nothing.
- All test suites pass and reduced motion shows every element.
- `DESIGN.md` describes the shipped system.
