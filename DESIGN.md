# Design: soft courts

Derived from the shipped code in `src/app/shop.css`, the Astryx theme in `themes/usp` and the pages that use them. The previous look (navy header, saturated court fields, Archivo) is kept on the `archive/old-ui` branch.

## Idea

A soft, light dashboard look (pastel tiles, big round corners, one typeface) around a loud landing poster. Each court still owns a color, now a pastel tint, and that tint follows the visitor from the home tile into the booking page and onto the pass.

## System (one set of rules on every page)

- **Page**: a periwinkle-to-mint ground (`#d9e5fb` to `#e2efea`). Tiles are `#f3f6fd` with 28px corners (18px inside), no borders, no drop shadows. Hairlines are `#d6dff1`.
- **Ink**: `#17191f` for text and the one dark accent (selected day, send bar, active nav item, the main hero button). Secondary text `#555c6e`.
- **Court tints**: basketball `#c8d8fb`, volleyball `#d3e7e0`, pickleball `#f3e4bd`, football `#24272f` (white text). Used only where they mean "this court": the home tiles, the booking page (page, header and aside all take the tint), the pass and the door check.
- **Hero**: the blue poster `#3f68cf` (`--poster`) with the gold headline `#f8c220` and white count. It was `#6a94ea` until December 2026, too light to read the gold on. The page loader and the link preview image use the same blue.
- **Type**: Plus Jakarta Sans for every word, the hero headline included. Headings 600 to 700 with slight negative tracking. The readability test bans all-caps and text under 14px, and paragraphs under 16px.
- **Layout**: one container, `.wrap` (1240px plus gutters), and one section-head shape (title left, short note right).
- **Controls**: Astryx on the `usp` theme: Plus Jakarta Sans, round corners, pill buttons at weight 600, pale periwinkle accent `#9fb8f6` with dark labels, light mode only. Change the theme with `npx astryx experimental theme editor set usp ...`, never by hand.
- **Status pills**: mint for open or approved, butter for pending or last court, grey for cancelled, taken or past.

## Parts

- **Header** (`.shop-header`): a light bar with pill nav links and an initial avatar. On booking it takes the court's tint.
- **Court tiles** (`.wall`, `.panel`): four tiles with the ball photo bleeding off, a pill bar with the open count and a dark round arrow. Hovering widens a tile.
- **Booking**: the court aside and the page share the tint; the form is one light sheet.
  - The day strip scrolls sideways (drag with a mouse, swipe, or the arrow button), with a fade where more days wait.
  - Times are rows with a status pill. The send bar appears once a block is picked.
  - "See the court" (`CourtPhotos`): a photo box; a click zooms a print, a second click opens it full screen.
- **Pass** (`.pass`): the court's tint with its ball inside the card. Pending passes show the approval steps (easyui Stepper). Approved passes show the QR on a plain plate. "Save pass" exports a flat version of the whole card.
- **Admin desk** (`.admin-shell`): a rounded rail that follows the section in view, stat tiles, the request list as rows (stacked on phones), the courts calendar as hairline rows, the block form with easyui inputs and menus.
- **Door check** (`.door-page`): the whole screen answers in the court tint, or red with "Not approved".

## Motion

- Eases: `expo` and `power4` out for page motion; small spring bounces only on picks (day tile, check, chip). Every animation sits behind `MOTION_OK` or `prefers-reduced-motion`, and reduced motion gets the final state.
- **Hero:** the cutouts fly in, the headline rises, then the header fades in.
- **Signature move:** a tile grows into a full-screen layer in its tint and becomes the booking page while the ball spins a full turn; "All courts" or the back button shrinks the page into its tile with the spin reversed. Guests skip it (they are sent to sign in) and get the page loader. Code: `src/components/motion/court-grow.ts`, `CourtWall.tsx`.
- **Page loader:** every internal link plays a blue cover with a randomly picked spinning ball (`PageTransition.tsx`). Links that animate their own way carry `data-own-motion`.
- **Forms:** sign-in and sign-up wave in the hero's blue and gold into a spinner; the booking form waves in the court's tints into "Request sent" (easyui WaveTransition).
- **Micro-interactions:** buttons press in, day tiles lift and bounce when picked, checks pop, slots slide on hover, rows tint, footer links draw an underline, the seal spins on hover.

## easyui pieces

Copied into `src/components/ui` by the shadcn CLI and owned here: `lock-input`, `origin-dropdown`, `slide-pagination`, `wave-transition`, `photo-box`, `stepper`. Local edits: `lock-input` (right slot clickable for the show-password button), `photo-box` (`onExpand`, no tiny all-caps label, no Japanese font stack, blue cover), `wave-transition` (ref write moved into an effect), `stepper` (one lint rule off). Their CSS variables are mapped to the site tokens at the end of `shop.css`.

## Not yet

- Real court photos (the photo box shows drawn placeholders) and the real GCash QR image.
- A clean football cutout. The soccer photo has a background and a brand mark.
- Owner sign-off on the Diadora and Wilson marks shown at large size.
