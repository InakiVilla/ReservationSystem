# Design: calm, premium redesign (2026-11-21)

## Context
User says the current site reads as "AI slop": loud neo-brutal poster kit (ink outlines, hard offset shadows, marigold pills on everything), sticker hero, filler headlines, motion for its own sake (ball physics, click sparks, page wipes). Goal: plan the whole site first, make users feel rewarded by being in it, and use motion only for micro-interactions. References: Dribbble yacht-booking and golf-course-booking apps (premium, calm, photo-led, card-based mobile booking).

## Decisions (user, 2026-11-21)
1. **Feel: premium, calm.** Booking feels like booking somewhere nice. Reward = smooth flow, crisp picks, a beautiful pass.
2. **Brand: keep colors, calm them.** Logo + name fixed. Court blue + marigold stay, used sparingly on a soft base. Fredoka and black ink outlines/hard shadows go.
3. **Booking: one page with a live summary bar** (not step sheets, not a grid).
4. **Build: Figma sketch first, then rebuild the UI layer.** Data layer, server actions, Supabase, RLS untouched.

## Grilling answers (user, 2026-11-21)
- Q1 Signed-out home: same court cards, no greeting/next-pass; "Book" → login → back.
- Q2 Reward: pass-lands moment once on first sight of an approved pass (Home or Passes, localStorage) **plus an approval email**.
- Q3 Summary bar total uses DB rate for the user's role; server receipt is final and wins.
- Q4 Payment ref in confirm sheet, only when total > 0, optional.
- Q5 Email via **Resend** called from `decideReservation` (`src/app/admin/actions.ts`) after a successful decision; best-effort (failure never blocks the decision). User supplies `RESEND_API_KEY` + sender domain. Recipient email looked up server-side (my call: Supabase auth admin with service-role key, server-only).
- Q6 Pickleball: Court 1·2·3 chips under the photo.
- Q7 **Admin gets a full redesign** (in Figma too).
- Q8 Done = checklist in Verification below.
- Q9 Admin: left nav with 4 views — Requests (default, pending badge), Calendar, Blocks, Activity (my call: routes `/admin`, `/admin/calendar`, `/admin/blocks`, `/admin/activity`, reusing `listQueue`, `buildCalendarGrid`, `createBlock`, `listAudit`).
- Q10 Verify page phone-first: huge valid/invalid state, name, court, time, one big Check in button, haptic on success.
- Q11 Emails: **Approved** (pass link, court, date, time) and **Declined** (kind, staff note from `decideReservation`'s `note`, link to book again). No "request received".
- Q12 Staff: quiet; rows slide out on approve/decline; "Queue clear" state when last pending is handled.

## Audit (impeccable, 2026-11-21)
- Detector regex scan of `src/`: 0 findings (rendered rules not run).
- Visual (from `docs/verification-2026-11/*.png`): everything shouts equally; poster hero + filler copy; booking spends a screen on a banner, sidebar steps duplicate numbered sections, "No open blocks" dead end, disabled CTA looks broken; passes page has no reward moment, cancelled rows dominate, QR card decorative; mono font mixes a third voice.

## Approaches considered
- **A. Figma sketch, then rebuild markup on new tokens + Tailwind + shadcn/Base UI (picked).** Clean result, removes poster structure.
- B. Rebuild, skip Figma, review live. Faster, user preferred to see frames first.
- C. Reskin `globals.css` in place. Fastest, but hero/sidebar structure stays — rejected.

## Design

### Visual system (my calls, user can correct)
- **Base:** warm off-white page (~#F7F6F2), white cards, hairline borders (~8% ink), one soft shadow (y4 blur16 ~6%). Radius 16 cards / 12 controls / full chips.
- **Color roles:** court blue (#3b5bdb) = primary action + selection. Marigold (#f5a93b) = *yours*: your pass, success, "approved". Neutral grays for everything else. Status: open = muted green dot, held = gray text "held", cancelled = gray.
- **Type:** Figtree only (already loaded). 600 for headings, 400/500 body, tabular numerals for times/prices. Drop Fredoka + Space Mono. Floor 14px, body 16px+ (PRODUCT.md).
- **Imagery:** existing real court photos lead every court card and the booking header. Stickers + ball cutouts retired (keep files only if `/credits` still needs them).
- **Copy:** plain and direct. "Book a court", "Your passes", "Tonight · 7–11 PM". No slogans.

### Pages
- **Home (`src/app/home-view.tsx`)**: greeting + date; "Your next pass" card if one exists (marigold edge); court cards (photo, name, price/block, "open tonight · 3 blocks left" from `summarizeForCards`); short "how it works" line. No hero poster, no rules strip, no ball dock.
- **Book (`src/app/booking/booking-flow.tsx`)**: photo header with court switcher (segmented, thumbnails); horizontal day strip (14 days) with open-count dots; block list (open / held / past states, held visible not hidden); empty day shows "Nothing open — next open: Tue 24" button instead of dead end; sticky summary bar (day · n blocks · total via NumberFlow) → "Request" opens Vaul confirm sheet → success state with "See your passes".
- **Passes (`src/app/passes/pass-view.tsx`)**: wallet layout. Upcoming passes as large boarding-pass cards (court photo strip, date/time, code, status). Pending shows "Waiting for staff". Past collapsed; cancelled behind a "Show cancelled" toggle. Pass detail: real QR (`qrcode` dep already installed), screen-brightness hint, cancel via existing AlertDialog.
- **Header (`src/components/BrandHeader.tsx`)**: logo, "Book", "Passes", account menu (existing Base UI Menu), Vaul drawer on mobile. No "Reserve now" shadow pill.
- **Auth, account, credits, error, not-found**: same tokens and parts, no flair.
- **Verify** and **Admin**: see Q9–Q12 above. Admin stays dense and exact.

### Micro-interactions (all ≤300ms, ease-out, off under reduced motion)
- Day pick: indicator slides, block list cross-fades.
- Block pick: check fills, `navigator.vibrate(8)` where supported, summary total ticks (NumberFlow).
- Request: button → spinner → check; sheet slides up.
- Approved pass first view: card lands once (scale .96→1, fade), marigold edge draws in. The one "big" moment. Track seen via localStorage.
- Card hover/press: photo scale 1.02, lift 1px; press scale .98.
- Toasts via existing Sonner, restyled.

### Cuts
`BallDock`, `BallLayer`, `ClickSpark`, `Sparks`, `HeroHeadline`, `HeroStickers`, `PageTransition`, `SmoothScroll`, `TextRoll`, `TransitionLink` (swap to `next/link`), `confetti.ts`, poster classes in `globals.css`. Then drop deps no longer imported: `matter-js`, `lenis`, `gsap`, `@gsap/react`, `html-to-image` (verify each by grep first).

### Reuse
- Data: `listFacilities`, `getAvailability`, `summarizeForCards`, `listMyReservations` (`src/lib/data/*`), `formatPhp`, `facilityArt`/`groupPhoto` (`src/lib/facility-art.ts`).
- Actions: `submitReservation`, `cancelReservation`, `checkIn` unchanged.
- UI: Base UI radio/checkbox groups already used in booking (keep for a11y), Base UI Menu + AlertDialog, Vaul, NumberFlow, Sonner, `Button` (`src/components/ui/button.tsx`, restyle variants).

### Left to the builder
Exact spacing scale, shadow values, icon choices (lucide), admin table details, desktop breakpoints beyond "same parts, wider (2-col cards, booking: photo left / picker right)".

## Execution phases
1. **Spec doc**: write this design to `docs/superpowers/specs/2026-11-21-calm-redesign-design.md`, commit.
2. **Figma sketch** (`figma:figma-use` + `figma:figma-generate-design`): new file, tokens as Figma variables. Frames: Home (signed-in + signed-out), Book (held block, Pickleball court chips, summary bar), Confirm sheet (with payment ref), Passes wallet, Pass detail, Verify (phone only), Admin Requests + Calendar (desktop), Approved + Declined emails. Student screens at 390 + 1440. User reviews and comments; iterate once.
**STOP HERE this round.** Design iteration in Figma will take several passes. Phases 3–5 wait for the user to say the frames are final.

_Later (not this round):_
3. **Implementation plan**: `superpowers:writing-plans` from approved spec + frames.
4. **Build** in order: tokens/globals → header → home → booking → passes/pass detail → verify → admin (4 views) → Resend emails (+ unit test that a mail failure doesn't fail `decideReservation`) → secondary pages → cuts + dep removal.
5. Write `DESIGN.md` (impeccable `document`) from shipped result.

## Verification
- `npm run lint`, `npx tsc --noEmit`, `npm test` (Vitest, currently 76 pass) stay green.
- Playwright e2e booking + passes flows pass (admin e2e already red from leftover `USP-1123-057`; note, don't mask).
- `impeccable detect http://localhost:3000` on each public page; `impeccable shot` at 390 and 1440, compare to Figma frames.
- Manual: keyboard through booking flow, reduced-motion on (no movement), screen reader labels on block list and sheet.
