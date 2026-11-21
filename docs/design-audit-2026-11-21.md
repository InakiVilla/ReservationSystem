# Design audit: USP Reservations (2026-11-21)

## Decisions (from the user, 2026-11-21)

1. **Direction: keep the poster, cut the noise.** Court blue and marigold stay. The four stickers stay, but only in the hero, with their peel-on opening animation back. Everything else becomes photo-led: a real photograph on all four facility cards, one shadow style, 16px and up for reading text, a new body font, no decorative filler, no tilt.
2. **Real ball photos.** Download free-license, high-resolution photos of a basketball, volleyball, pickleball and soccer ball (Pexels, Unsplash or Wikimedia Commons), cut them to round images, and credit them on `/credits`. The same goes for a soccer field photo for the football card.
3. **Page-wide ball physics.** The balls rest in a dock under "Good to know". They can be grabbed and thrown anywhere on the page, bounce off the viewport edges, and settle back in the dock. One physics engine, paused when nothing moves.
4. **Plan first.** No redesign work starts until the user approves the plan. The one-line booking fix below was applied before that instruction arrived.

Three audits run against the live dev server (`localhost:3000`) and the source:

- **impeccable**: `npx impeccable detect` on `src/` and on the running pages (deterministic detector, 62 rules).
- **unslop**: the `references/signs.md` checklist from the unslop skill (heydamir), walked by hand.
- **taste** (`design-taste-frontend` 2.5.1): its house rules and checklist, read from the public repo and applied by hand. Its own gate scripts are not installed, so nothing here comes from `gate.mjs`.

## Bug found and fixed

**Booking: the time list looked missing after picking a date.** `ClickSpark` wraps the date row and the slot list in a `div` with `h-full`. Inside the booking grid that resolved to about 996px, so each wrapper became a tall empty box and "Choose a time" landed roughly a screen below the dates. Removed `h-full` from `src/components/ClickSpark.tsx`. Verified in the browser: the slot list now sits directly under the dates.

## Performance (the lag)

| Finding | Where | Effect |
| --- | --- | --- |
| Four sticker PNGs at 1920x1920, 5 to 6 MB each, plus a 2.8 MB logo | `src/assets/processed/*.png` | About 26 MB of images. Served as raw `<img>`, not through `next/image` |
| The same stickers loaded again in the cards, booking choices, the heading sticker and the ball pile | `facility-art.ts` consumers | Repeated decode of 1920px images at 45px to 360px |
| Four live WebGL contexts in the hero, each uploading a 1920px texture | `HeroStickers.tsx` / `StickerPeel.tsx` | Main-thread and GPU cost on load, jank while the headline animates |
| Matter.js engine, GSAP ticker, Lenis and the gravity photo trail all running on the home page | `BallPile`, `GravityTrail`, `SmoothScroll` | Constant per-frame work, the trail reacts to every mouse move |

## impeccable findings

- Low contrast: `#eff2ff` and `#ffffff` on court blue `#5b7fe8` at 3.3:1 and 3.7:1 (needs 4.5:1). Court blue as text on white at 3.7:1.
- Marigold on court blue at 1.9:1. The hero headline only reads because of the ink outline.
- Overused font: Plus Jakarta Sans is 71% of all text.
- Cream page background `#fffbf2`, the default "tasteful AI" surface.
- Kicker above heading: "PLAY YOUR WAY" over "Choose your home court".
- Advisory: hard offset shadows on nearly every element, and a one-word last line in a card description.

## unslop findings

- **Type**: almost every label, button, pill and note is 12px at weight 700 to 800. Body is 15px, card copy 12px. Uppercase tracked labels everywhere: `PLAY YOUR WAY`, `GOOD TO KNOW`, `RESERVATION REQUEST`, `MAKE A REQUEST`, `STEP 04 · READY FOR REVIEW`, card types, status pills.
- **Decoration filler in the hero**: diagonal poster lines, two `✦` stars, a dashed court ring, a corner arc, a halftone patch, and the `USP · EST. 2026 / CAMPUS PLAYBOOK` serial.
- **Sparkle icons**: the `Sparkles` lucide icon on the booking eyebrow.
- **Every element is a pill with a hard ink shadow**: nav CTA, hero button, status chips, step numbers, filters, date month tag, slot status. Nothing leads because everything is loud.
- **Motion**: cards sit tilted and rotate on hover; `back.out(2)` overshoot on the headline; `hover:scale` and rotate on stickers and arrow buttons; every section fades in on scroll.
- **Copy**: headlines end in periods ("Book your court.", "home court.", "next move."); two stacked headlines on the booking page ("Make your next move." then "Your game starts here."); "Nice move." on success; `Slot(s)`.

## taste findings

- Cards are tilted (taste bans tilt), and cards fade in on scroll (taste bans card and section fade-ins).
- List and card text below 16px.
- Captions and labels on images: the `CAMPUS PLAYBOOK` serial and the sticker text baked into the art.
- The football card has no photograph, while the other three do.
- The same four stickers appear in six places: the hero, the cards, the "home court" heading, the booking facility choices, the footer ball pile and the 404 pile.

## Your notes, mapped to causes

| Note | Cause |
| --- | --- |
| Opening animation lacking and laggy | 26 MB of PNG plus four WebGL contexts load at the same moment as the headline drop |
| Headline letters do not fit together | `SplitText` masks every character in its own clipped box. The heading uses negative tracking and a five-way `text-shadow` outline, so each mask cuts the outline at the seams between letters |
| Sticker opening animation gone | `StickerPeel` runs with `intro={false}`. The CSS `sticker-arrive` animation still plays, but the plain images are hidden 350ms later when the WebGL copies swap in |
| Text too small | A previous pass set 64 font sizes to 12px |
| Raining images in "Choose your home court" | `GravityTrail` spawns photos on every mouse move |
| No background image on the soccer card | `groupPhoto` has no football entry |
| Stickers reused too much | Six places, listed above |
| Cards feel like AI slop | Tilt, hard ink shadow, sticker on a flat tint, uppercase micro-labels, 12px copy |
| Balls are stickers, only bounce in the footer | `BallPile` renders the sticker PNGs and only exists in the footer and on the 404 page |
| Booking time step missing | Fixed, see the top of this file |
