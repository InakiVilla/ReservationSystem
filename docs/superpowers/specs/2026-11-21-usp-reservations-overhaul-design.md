# USP Reservations: working system + playful motion overhaul (design)

Date: 2026-11-21
Status: approved direction, awaiting review of this document
Source of truth for requirements: `SRS.md` (repo root)

## 1. Intent

USP Reservations is a school sports facility reservation site that a student team built and then left alone for a while. It looks good (a sports-poster style with blue, marigold, ink outlines and sticker art), but it is a frontend-only demo: every booking lives in `sessionStorage`, roles come from a "Demo:" dropdown, and prices, availability and history are hardcoded.

The team will present it to the school, and the school expects a **working system**. The owner also wants the homepage to reach "awwwards level" through **playful, good-looking animation built from real, proven presets**. The visual design itself must stay recognisably the original.

Success means:
- A student can sign in, see real availability, request a court, and get a real pass with a scannable QR code.
- Two people can never hold the same court at the same time. The database enforces this.
- Staff can sign in, approve or reject requests, verify payment, block courts for maintenance, and check people in by scanning the QR code.
- The site keeps its current look, and moves in a way that feels crafted, not generic.

## 2. Goals, non-goals, anti-goals

**Goals**
1. Real backend on Supabase (Auth + Postgres + Row Level Security), replacing every piece of mock data and `sessionStorage`.
2. Every SRS rule that is decided gets implemented: separate pickleball courts, 2-hour blocks, weekday 7–11 PM, availability from hours + reservations + blocks, double-booking prevention in the database, admin approval, payment verification, QR verification, audit log.
3. Every bug found in the audit is fixed (see §8).
4. The approved animation set from §6 is implemented with GSAP and React Bits, with reduced-motion fallbacks.
5. It deploys so the school can open it from a URL.

**Non-goals**
- Online payment processing (GCash, card). Payment stays manual: the user enters a reference number and staff verify it.
- Email or SMS notifications. Status lives in the app.
- A native mobile app or an in-app camera scanner. A phone camera opening the QR link is enough.
- A visual redesign. The palette, fonts and layout stay.

**Anti-goals** (fails even if it "works")
- Availability or double-booking checked only in the browser.
- Admin access enforced only on the client.
- Animation that loops by itself, blocks reading, or ignores `prefers-reduced-motion`.
- AI-generated imagery. Photos come from Pexels only, and the sticker art stays as is.
- Restyling the site into something else (the owner rejected six alternative directions; the original is the brand).

## 3. Constraints

- **Next.js 16.3.1** (App Router, React 19.2). This version differs from older docs. Read `node_modules/next/dist/docs/` before writing code. Key facts confirmed there:
  - Middleware is now **Proxy**: the file is `src/proxy.ts` and it exports `proxy`.
  - `cookies()` is async: use `await cookies()`.
  - Proxy is for optimistic checks only. Real authorisation happens in server code and the database.
- **Supabase**: `@supabase/ssr@0.12.4` and `@supabase/supabase-js@2` are already installed. `supabase/config.toml` exists (project_id `ReservationSystem`).
  - New tables are **not** exposed to the Data API by default. Every migration must `GRANT` what the `anon` and `authenticated` roles need, and RLS must be on.
- Styling: Tailwind v4 + `globals.css` (handwritten BEM-style classes), shadcn (`base-nova`), lucide icons, fonts Fredoka / Plus Jakarta Sans / Space Mono via `next/font`.
- Motion libraries already installed: `motion` (Framer Motion) and `lenis`. GSAP is to be added. GSAP and **all** its plugins are free for commercial use since 3.13 (Webflow licence).
- Currency is PHP (₱). Time zone is **Asia/Manila**.
- The team is students, so code must be readable and the stack small.

## 4. Approaches considered

| Approach | What it means | Trade-off |
|---|---|---|
| **A. Supabase backend (chosen)** | Supabase Auth + Postgres + RLS; Next.js Server Actions call it; double-booking blocked by a Postgres exclusion constraint | Already installed and configured. The database enforces the rules, as the SRS demands. Free tier is enough. Students need to learn RLS. |
| B. Next.js API routes + SQLite/Prisma | Own auth, own DB on the server | More code to write and secure. SQLite on serverless hosting is awkward. |
| C. Keep it a frontend demo, just polish | `localStorage` + fake data | Fails the "working system" requirement. |

The owner described outcomes ("a working system", "not broken"), so the how is my call: **A**. It builds on what the repo already has.

For motion, the owner chose the presets (§6). GSAP is the engine for custom timelines. React Bits gives drop-in components for the sticker, card and spark effects. The existing `motion` package stays only where it is already used for simple scroll reveals, so we avoid a rewrite.

## 5. System design

### 5.1 Roles

| Role | Who | Can | Price modifier (from existing code) |
|---|---|---|---|
| `student` | default for new sign-ups | book, cancel own, see own passes | 0% off |
| `staff` | school staff | same as student | 20% off |
| `board` | board members | same as student | 100% off |
| `admin` | facility personnel | everything + admin desk | 100% off |

Discounts come from the team's existing `user-provider.tsx`. They are kept but now applied on the server. The role is stored in `profiles.role` and only admins can change it.

### 5.2 Facilities (seed data)

| slug | name | type | location | rate per 2-h block | status |
|---|---|---|---|---|---|
| basketball | Basketball Court | basketball | Athletics Center · Level 1 | ₱180 | available |
| volleyball | Volleyball Court | volleyball | Athletics Center · Level 2 | ₱150 | available |
| pickleball-1 | Pickleball Court 1 | pickleball | West Campus · Court A | ₱0 | available |
| pickleball-2 | Pickleball Court 2 | pickleball | West Campus · Court B | ₱0 | available |
| pickleball-3 | Pickleball Court 3 | pickleball | West Campus · Court C | ₱0 | available |
| football | Football Field | football | South Field Complex | null | unavailable ("Schedule pending") |

The rates come from the current facility cards. The old flat ₱1000 per slot was a bug.

### 5.3 Operating hours (defaults, editable by admin later in the DB)

- Weekdays (Mon–Fri), all courts except football: 19:00–23:00 → blocks 19–21 and 21–23. "7–11 PM" means booking both blocks.
- Weekends (Sat–Sun): 09:00–23:00 → seven 2-hour blocks. **This is a default.** The SRS says weekend hours are still to be confirmed with the client, and these values match what the current UI shows.
- Football: no hours until the school sets them, so it shows as "Schedule pending" and can't be booked.

### 5.4 Booking rules (defaults, marked for confirmation with the school)

- A booking window of 14 days ahead, including today (the current UI shows 15 dates).
- One request covers one date. It can include several blocks and several pickleball courts on that date.
- At most 2 blocks (4 hours) per facility per user per day.
- **A pending request holds its slot** (SRS open question; we pick "yes" so two people can't request the same block). Rejected or cancelled requests free the slot.
- Admin-created reservations are approved immediately.
- Users can cancel their own pending or approved booking until its start time.
- Blocks that have already started can't be booked.

### 5.5 Data model (Postgres, `public` schema)

```
profiles(id uuid pk → auth.users, full_name text, role user_role default 'student', created_at)
facilities(id uuid pk, slug text unique, name, type facility_type, location, description,
           capacity int, rate_php numeric(10,2) null, status facility_status, image_path text, sort int)
facility_hours(id, facility_id fk, weekday smallint 0-6, opens time, closes time, block_minutes int default 120)
facility_blocks(id, facility_id fk, period tstzrange, reason text, created_by fk profiles, created_at)
reservations(id uuid pk, code text unique  -- human ID like USP-1123-041,
             user_id fk profiles, status reservation_status default 'pending',
             booking_date date, subtotal_php, discount_php, total_php,
             payment_status payment_status, payment_ref text null,
             decided_by fk profiles null, decided_at, decision_note text,
             created_at, updated_at)
reservation_items(id, reservation_id fk, facility_id fk, period tstzrange,
                  status reservation_status  -- mirrors parent, used by the constraint
                  )
check_in_tokens(id, reservation_id fk unique, token text unique, checked_in_at, checked_in_by)
audit_log(id bigserial, actor_id, action text, entity text, entity_id uuid, details jsonb, created_at)
```

Enums:
- `user_role`: student | staff | board | admin
- `facility_type`: basketball | volleyball | pickleball | football
- `facility_status`: available | unavailable | maintenance
- `reservation_status`: pending | approved | rejected | cancelled | completed
- `payment_status`: not_required | unpaid | submitted | verified

**Double-booking prevention.** Enable `btree_gist` and add:

```sql
alter table reservation_items add constraint no_overlap
  exclude using gist (facility_id with =, period with &&)
  where (status in ('pending','approved'));
```

Facility blocks are checked inside `create_reservation`: the function rejects any item that overlaps a `facility_blocks` row for the same facility. In the other direction, `create_block` refuses a block that overlaps pending or approved items and returns their codes, so an admin must reject those first. That keeps the rule simple: a slot is held by a booking or a block, never both (my call).

A trigger on `auth.users` insert creates the `profiles` row, using `full_name` from the sign-up metadata and role `student`.

**Booking is one database function** (`create_reservation(p_booking_date, p_items jsonb, p_payment_ref text)`, `security definer`). It runs these steps in one transaction:
1. Validates hours, window, limits and facility status.
2. Prices on the server using the facility rate and the caller's role discount.
3. Inserts the reservation and its items. The constraint raises on overlap, and the function maps that to a friendly error.
4. Writes the audit log.

The client never sends prices.

**Status changes** (`decide_reservation`, `cancel_reservation`, `verify_payment`, `check_in`) are also `security definer` functions. Each checks the caller's role, keeps `reservation_items.status` in sync, creates the check-in token on approval, and writes the audit log.

**RLS**
- `facilities` and `facility_hours`: anyone can read; only admins can write.
- `facility_blocks`: signed-in users can read; only admins can write.
- `reservations` and `reservation_items`: owners read their own, admins read all. All writes go through the functions, so there are no direct insert or update policies for students.
- `profiles`: users read and update their own `full_name` only; admins can read all and change roles.
- `audit_log`: admins read only.
- **Availability view** `public_availability`: a security-definer function `get_availability(p_date date)`. It returns per facility per block: open, held, booked, blocked, past or closed. It never reveals other users' names.

### 5.6 Pages and flows

| Route | Who | What |
|---|---|---|
| `/` | everyone | Homepage (original design + motion). Facility cards show the **real** count of open blocks today. |
| `/login`, `/signup` | guests | Supabase email + password. Optional `ALLOWED_EMAIL_DOMAIN` env restricts sign-up to the school domain. |
| `/booking?facility=slug` | signed-in | The original booking board, now live: <ul><li>facility (pickleball shows courts 1–3)</li><li>date (14 days)</li><li>blocks from `get_availability`</li><li>server-computed summary</li><li>optional payment reference for paid courts</li><li>submit through a Server Action</li></ul> |
| `/passes` | signed-in | Real upcoming reservations with a status pass and a **real QR code** that encodes `/verify/<token>` (approved only). History is paginated from the DB. |
| `/admin` | admin | Request queue: <ul><li>filters and search</li><li>approve / reject with a note</li><li>verify payment</li></ul> Also has a CourtReserve-style **all-courts calendar** for a chosen date, a block-a-court form, and an audit list. |
| `/verify/[token]` | admin | Shows the reservation and a "Check in" button. Non-admins see "Show this at the desk". |
| `/account` | signed-in | Name and role display, plus sign out. |

`src/proxy.ts` refreshes the Supabase session cookie and does an optimistic redirect from `/booking`, `/passes`, `/account` and `/admin` to `/login`. Real checks happen in a server Data Access Layer (`src/lib/auth/dal.ts` → `requireUser()`, `requireAdmin()`) and in RLS.

The **"Demo:" role switcher and `user-provider.tsx` are removed.** The role comes from the session.

### 5.7 Deployment

- Dev: Supabase CLI local stack (`supabase start`), migrations in `supabase/migrations/`, seed in `supabase/seed.sql`.
- Presentation: a Supabase cloud project (free tier) plus Vercel (free tier). Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (anon), `NEXT_PUBLIC_SITE_URL`, optional `ALLOWED_EMAIL_DOMAIN`. Use no service-role key in the app.
- The first admin is promoted with a documented SQL snippet run in the Supabase SQL editor, or with `psql` locally. It isn't an app route:
  `update public.profiles set role = 'admin' where id = (select id from auth.users where email = '<email>');`
  `supabase/seed.sql` creates local test users (`student@usp.test`, `admin@usp.test`) for development only.
- Email confirmation: local config has it off. On the cloud project, turn off "Confirm email" for the presentation, or keep it on with a working SMTP; record the choice in the README.

## 6. Motion design (owner-approved presets)

The visual design is unchanged. Motion is added on top. All of it:
- uses `gsap.matchMedia()` with `(prefers-reduced-motion: no-preference)`; when reduced, elements render in their final state and drag still works without the fling physics.
- never loops by itself; it plays on load, scroll, hover, click or drag only.
- animates only `transform` and `opacity` (no layout properties).

| # | Where | Preset (real source) | Implementation |
|---|---|---|---|
| M1 | Hero headline "BOOK YOUR COURT." | GSAP SplitText poster drop, as in the Warhol Arts site (Codrops 2025-04-01) | `SplitText` chars plus mask; chars rise and scale from 0.6 with a 0.03 stagger and a marigold-to-white colour step on "YOUR". Plays once on load. SplitText's built-in aria handling keeps the heading readable. |
| M2 | Hero stickers (4) | **React Bits Sticker Peel** (`npx shadcn@latest add @react-bits/StickerPeel-TS-TW`) | Replaces the 4 `<img class="hero-sticker">`. Gloss finish, bounded to the hero, fixed initial positions and rotations as today. Each is keyboard-focusable with an aria-label. On touch, a tap plays a peel preview. Lazy-loaded client component (WebGL) with the static PNG as fallback. |
| M3 | Section headings ("home court.") | Click-to-cycle elastic stickers, as in Maxima Therapy (Codrops 2026-04-06) | Clicking or pressing Enter on the heading cycles through the 4 sport stickers beside it with `elastic.out(1.2, 0.8)` scale-in. The heading is wrapped in a `<button>` with an aria-label. |
| M4 | Facility cards | **React Bits Bounce Cards** (`@react-bits/BounceCards-TS-TW`). Install it, read its GSAP logic, and apply that logic to our own card markup; it's built for photo cards, so don't drop it in as is | Keeps the existing card markup and tilts. On scroll-in, the cards bounce into their tilted fan; on hover, the hovered card straightens and lifts while its neighbours spread. On mobile, cards stack with a simple rise-in. |
| M5 | Facilities section background | Gravity image trail (Made With GSAP × Codrops 2026-05-20) | On pointer move over the facilities section (desktop only), Pexels photos spawn at the cursor, fall, bounce once and fade. Distance-throttled, with a pooled set of up to 8 `<img>` nodes. Disabled on touch and reduced motion. |
| M6 | Booking: date tiles + slot rows | **React Bits Click Spark** (`@react-bits/ClickSpark-TS-TW`) | Wraps the date row and slot stack. Sparks use the poster ✦ shape in marigold and ink. |
| M7 | Booking success + admin Approve | GSAP "Flair confetti" (official GSAP CodePen MYYvaLy) | A one-shot confetti burst with Physics2D in marigold `#f5a93b`, court blue `#5b7fe8`, ink `#17171a` and cream. It fires once per success, from the button's position. |
| M8 | Nav links + "Reserve now" | Text Roll Hover (GSAP Vault pattern, rebuilt free with SplitText) | Letters roll to a duplicate face on hover and focus, starting from the side the pointer entered. |
| M9 | Footer (homepage) and 404 | Physics pile, as in Flim (Codrops 2026-01-14) | `matter-js` drives 4 sport-ball stickers (cut from the existing sticker PNGs) that drop into the footer when it scrolls into view. People can grab and toss them; the DOM elements are synced to bodies each frame. Pauses when offscreen. |
| M10 | Page transitions | ASD Baronissi-style GSAP transitions | A marigold panel with an ink edge wipes up on route change, and the incoming page's `[data-reveal]` elements rise in. Built with a client `TransitionLink` + GSAP timeline (no extra library). Skipped under reduced motion. |
| M11 | Booking page backdrop | Oasis booking concept (Dribbble), a full-bleed real photo | The booking intro section gets the Pexels "basketball on blue court" photo, full-bleed, under a dark ink overlay at 55%, with the board on top. |
| M12 | Admin calendar | CourtReserve "all courts" overview | A grid of facilities by blocks for a picked date. Cells show held / approved / blocked / open; clicking a cell opens that request or the block form. |

Lenis stays, but `respectReducedMotion` becomes `true`. GSAP ScrollTrigger is wired to Lenis (`lenis.on('scroll', ScrollTrigger.update)` and GSAP's ticker drives `lenis.raf`).

**Photos (Pexels, free licence), downloaded into `public/photos/`, with credits on `/credits`:**

| File | Pexels ID | Use |
|---|---|---|
| `basketball-blue-court.jpg` | 34688571 | Basketball card hover photo, booking backdrop, trail |
| `pickleball-shadows.jpg` | 15390858 | Pickleball card hover photo, trail |
| `volleyball-indoor.jpg` | 17557539 | Volleyball card hover photo, trail |
| `campus-court-aerial.jpg` | 2968077 | "Good to know" strip background, trail |
| `pickleball-night.jpg` | 35775691 | Weeknight 7–11 PM note, trail |

Serve them with `next/image`, sized to 1600 px max. Keep them out of the hero, which stays sticker art.

## 7. Small accessibility fixes, kept within the original look (my call)

- Raise text below 12 px (8–11 px labels across `globals.css`) to at least 12 px. The layout and fonts stay the same.
- The mobile menu button opens a real sheet with the nav links. It's dead today.
- Add `alt` text that describes the stickers, and make icon-only buttons have aria-labels.
- Make the 404 page use the site's styles (it is currently generic slate/blue).

## 8. Bugs to fix (from the audit)

1. Prices: a flat ₱1000 per slot ignores facility rates → server pricing from `facilities.rate_php` (§5.5).
2. Football card links to `/booking?facility=football`, but booking only lists 3 facilities → booking shows football as "Schedule pending", and the card CTA becomes disabled text.
3. "Held" slots are hardcoded and the same for every date and court → `get_availability`.
4. 7–9 and 7–11 PM can both be selected (overlap) → the UI uses blocks only; "7–11 PM" is the two blocks together.
5. Switching the date wipes the cart → by design one request covers one date. Show a confirm toast before clearing.
6. Roles are client state; a refresh makes you a guest; anyone can become admin → Supabase Auth plus the DAL plus RLS.
7. `/admin` flashes `null` and redirects on the client → server-side `requireAdmin()` redirect.
8. The success screen says "Total Paid" though nothing is paid → "Total due" plus the payment status.
9. `/passes` shows fake fallback bookings and fake history → real queries, with an empty state that sells "Reserve a court".
10. "Save pass image" does nothing → it downloads a PNG of the pass and QR (`html-to-image`).
11. QR is decorative → real QR (`qrcode` package, SVG) to `/verify/<token>`.
12. Admin "Tonight at a glance" ignores dates → it's replaced by the all-courts calendar (M12).
13. The mobile menu does nothing → §7.
14. Lint: `react-hooks/set-state-in-effect` in `passes/page.tsx` and an unused `Clock3` → resolved by moving to server data.
15. Lenis `respectReducedMotion: false` → `true`.
16. Hydration jump: dates start as hardcoded Aug 2026 → compute dates on the server in Asia/Manila and pass them as props.
17. Copy that says "frontend demo" or "demo queue" is removed.

## 9. Testing

- **Unit (Vitest):** `src/lib/schedule.ts` (block generation for weekday and weekend, Asia/Manila boundaries, past blocks) and `src/lib/pricing.ts` (a display mirror of the SQL pricing).
- **Database (pgTAP through `supabase test db`):**
  - The overlap constraint rejects a second pending item on the same court and block.
  - It allows the same block on a different pickleball court.
  - It allows a block again after rejection.
  - RLS: a student can't read others' reservations, and only an admin can call `decide_reservation`.
- **E2E (Playwright), against the local stack:**
  1. Sign up, book, then see the pending pass.
  2. Admin approves, then the pass shows approved with a QR code.
  3. Open the verify link and check in.
  4. A second user can't take the same block.
  5. A reduced-motion run has no console errors.
- `npm run lint`, `npx tsc --noEmit` and `npm run build` are clean.

## 10. Open items for the school (defaults ship; confirm before go-live)

These are SRS §15 items. The system ships with the defaults above, and each is a DB value, not code:
- Football schedule and rate (shipped as unavailable).
- Weekend opening hours (shipped as 09:00–23:00).
- Final rates (shipped ₱180 / ₱150 / free).
- Cancellation cutoff (shipped: any time before start).
- Payment deadline (not enforced).
- Whether pending requests hold a slot (shipped: yes).
- Who may sign up (shipped: anyone, or restricted with `ALLOWED_EMAIL_DOMAIN`).
- Maximum duration (shipped: 2 blocks per facility per day).
- Admin override of existing reservations (not built: admins reject, then book).

## 11. Left to the builder

- Exact copy for empty states and error toasts. Keep the existing voice, short, with no exclamation marks.
- Component boundaries inside each page.
- How to cut the 4 ball shapes for M9. Crop the existing sticker PNGs to round masks in CSS; don't create new art.
