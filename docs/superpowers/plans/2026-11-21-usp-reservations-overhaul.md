# USP Reservations Overhaul Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the USP Reservations frontend demo into a working Supabase-backed reservation system, keeping the original poster design and adding the owner-approved playful GSAP/React Bits motion.

**Architecture:** Next.js 16 App Router with Server Components and Server Actions. A Supabase client per request (`@supabase/ssr`), a server Data Access Layer for auth, and Postgres for all rules. Booking, approval, cancellation, blocking and check-in are `security definer` SQL functions. An exclusion constraint makes double-booking impossible. Motion is client-only, layered on the existing markup, and gated by `gsap.matchMedia()` for reduced motion.

**Tech Stack:** Next.js 16.3.1, React 19.2, TypeScript, Tailwind v4 + `src/app/globals.css`, Supabase (Auth, Postgres 15+, RLS, pgTAP), GSAP 3.13+ (SplitText, ScrollTrigger, Physics2D, Draggable/Inertia), `@gsap/react`, React Bits (via shadcn registry), `matter-js`, `qrcode`, `html-to-image`, `lenis`, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-11-21-usp-reservations-overhaul-design.md`. Read it fully before Task 1. Section numbers below (§x) refer to it. `SRS.md` is the requirements source.

## Global Constraints

- Read `node_modules/next/dist/docs/` before writing any Next.js code (`AGENTS.md`). Middleware is **`src/proxy.ts` exporting `proxy`**, and `cookies()` must be awaited.
- The visual design stays as is. Keep the palette (`#5b7fe8` court blue, `#f5a93b` marigold, `#17171a` ink, `#fffbf2` cream), Fredoka / Plus Jakarta Sans / Space Mono, and the existing CSS classes. No restyle.
- No AI-generated images. Photos come only from the 5 Pexels IDs in §6. The sticker PNGs in `src/assets/processed/` stay as they are.
- Time zone `Asia/Manila` everywhere dates or blocks are computed, on the server and in SQL. The server may run in UTC.
- Currency is PHP, shown as `₱180.00`. Prices are computed only in SQL (`create_reservation`). The client never sends a price.
- Every Supabase migration enables RLS on new tables and `GRANT`s explicitly to `anon` / `authenticated`. New tables are not auto-exposed.
- No service-role key in the app or in `NEXT_PUBLIC_*`.
- Motion: only `transform` / `opacity`; nothing loops by itself; everything goes inside `gsap.matchMedia()` with `(prefers-reduced-motion: no-preference)`. Content is visible by default if JS or animation fails.
- Copy: short, existing voice, no exclamation marks, and no "demo" wording anywhere in the UI.
- Commit after every task with a conventional message (`feat:`, `fix:`, `test:`, `chore:`).

## Review Focus

1. **Manila midnight on a UTC server.** At 2026-11-21T16:30Z it is 00:30 on Nov 22 in Manila. "Today" must be `2026-11-22`, and the 21:00–23:00 block on Nov 21 is past. Test it in Task 2 (`bookingDates`, `blocksFor`).
2. **Two people submit the same block at once.** Exactly one succeeds. The other sees "Someone just took that slot. Pick another time." and is not shown a raw Postgres error. The pgTAP test is in Task 4; the error-mapping unit test is in Task 7 (`mapBookingError('23P01')`).
3. **URL tampering.** `/booking?facility=football`, or a hand-crafted action payload with a football block, a past block, a block 20 days out, or 3 blocks on one court, is rejected by SQL with the matching code. pgTAP tests are in Task 4.
4. **Session expires mid-booking.** The Server Action returns `{ ok: false, error: 'Please sign in again.' }` and doesn't throw. Test in Task 7 (`submitReservation` with no session → that result).
5. **Reduced motion or touch device.** The hero heading, all 4 stickers, the facility cards and the footer balls are visible, nothing is stuck at `opacity: 0`, and there are no console errors. Playwright test in Task 19 with `reducedMotion: 'reduce'` and a mobile viewport.

---

## File structure

```
supabase/
  migrations/20261121000001_schema.sql        tables, enums, grants, RLS, profile trigger
  migrations/20261121000002_booking_fns.sql   exclusion constraint + all rpc functions
  seed.sql                                    facilities, hours, local test users
  tests/database/01_rls.test.sql              pgTAP: RLS
  tests/database/02_booking.test.sql          pgTAP: overlap, rules, decisions
src/
  proxy.ts                                    session refresh + optimistic redirects
  lib/time.ts                                 Manila dates (pure)
  lib/schedule.ts                             block generation (pure)
  lib/pricing.ts                              display pricing mirror (pure)
  lib/format.ts                               ₱ and time-label formatting (pure)
  lib/supabase/server.ts | client.ts          Supabase clients
  lib/database.types.ts                       generated
  lib/auth/dal.ts                             getUser / requireUser / requireAdmin
  lib/data/facilities.ts                      listFacilities, getAvailability
  lib/data/reservations.ts                    listMyReservations, listQueue, getByToken
  lib/booking-errors.ts                       mapBookingError
  app/(auth)/login/page.tsx, signup/page.tsx, actions.ts
  app/account/page.tsx
  app/booking/page.tsx, booking-flow.tsx, actions.ts
  app/passes/page.tsx, pass-view.tsx, actions.ts
  app/admin/page.tsx, admin-desk.tsx, courts-calendar.tsx, block-form.tsx, actions.ts
  app/verify/[token]/page.tsx, actions.ts
  app/credits/page.tsx
  app/not-found.tsx                           restyled + physics pile
  components/BrandHeader.tsx                  session-aware, mobile sheet, text roll
  components/motion/
    gsap.ts                                   plugin registration (client)
    SmoothScroll.tsx                          Lenis + ScrollTrigger sync (moved)
    HeroHeadline.tsx        M1
    TextRoll.tsx            M8
    HeroStickers.tsx        M2 (wraps React Bits StickerPeel)
    StickerHeading.tsx      M3
    FacilityFan.tsx         M4
    GravityTrail.tsx        M5
    Sparks.tsx              M6 (wraps React Bits ClickSpark)
    confetti.ts             M7
    BallPile.tsx            M9
    PageTransition.tsx, TransitionLink.tsx   M10
  components/ui/...                           React Bits installs land here (shadcn)
public/photos/*.jpg                           5 Pexels photos
tests/unit/*.test.ts                          Vitest
tests/e2e/*.spec.ts                           Playwright
```

Delete: `src/components/user-provider.tsx`, `src/components/demo-switcher.tsx`, `src/lib/facilities.ts` (replaced by DB plus `src/lib/facility-art.ts` for the sticker image map), `structure.txt`.

---

## Phase A: Working system

### Task 1: Tooling and test harness

**Files:**
- Modify: `package.json`, `.gitignore`
- Create: `vitest.config.ts`, `playwright.config.ts`, `tests/unit/smoke.test.ts`, `.env.example`

**Interfaces:**
- Produces: scripts `test` (vitest run), `test:e2e` (playwright test), `db:start` (`supabase start`), `db:reset` (`supabase db reset`), `db:test` (`supabase test db`), `db:types` (`supabase gen types typescript --local > src/lib/database.types.ts`).

- [ ] **Step 1:** Install runtime deps: `npm i gsap @gsap/react matter-js qrcode html-to-image`. Install dev deps: `npm i -D vitest @playwright/test supabase @types/matter-js @types/qrcode`. Then run `npx playwright install chromium`.
- [ ] **Step 2:** Add the scripts above. `vitest.config.ts` uses the `@` → `src` alias, the `node` environment, and includes `tests/unit/**/*.test.ts`. `playwright.config.ts` uses `testDir: tests/e2e`, `webServer: { command: 'npm run dev', url: 'http://localhost:3000', reuseExistingServer: true }`, and `use.baseURL` set to the same URL.
- [ ] **Step 3:** `.env.example` lists `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_SITE_URL=http://localhost:3000` and `ALLOWED_EMAIL_DOMAIN=` (empty means anyone can sign up). Add `test-results/` and `playwright-report/` to `.gitignore`.
- [ ] **Step 4:** Write `tests/unit/smoke.test.ts` with `expect(1 + 1).toBe(2)`. Run `npm test`. Expected: 1 passed.
- [ ] **Step 5:** Prerequisite check: Docker Desktop is running. Then run `npx supabase start`. Expected: it prints the API URL `http://127.0.0.1:54321` and an anon key. Copy both into `.env.local`.
- [ ] **Step 6:** Commit `chore: add test tooling, gsap, supabase cli`.

### Task 2: Manila time, block schedule, pricing, formatting (pure)

**Files:**
- Create: `src/lib/time.ts`, `src/lib/schedule.ts`, `src/lib/pricing.ts`, `src/lib/format.ts`
- Test: `tests/unit/time.test.ts`, `tests/unit/schedule.test.ts`, `tests/unit/pricing.test.ts`

**Interfaces:**
- Produces:
  - `TZ = 'Asia/Manila'`
  - `manilaToday(now?: Date): string`, returning `'YYYY-MM-DD'`
  - `bookingDates(now?: Date, days = 14): BookingDate[]`, where `BookingDate = { iso: string; weekday: number /*0=Sun*/; day: string /*'MON'*/; date: string /*'23'*/; month: string /*'NOV'*/; year: number; isWeekend: boolean; isToday: boolean }`
  - `type HoursRow = { weekday: number; opens: string /*'19:00'*/; closes: string; blockMinutes: number }`
  - `type Block = { start: string /*ISO with +08:00*/; end: string; label: string /*'7:00–9:00 PM'*/; isPast: boolean }`
  - `blocksFor(dateIso: string, hours: HoursRow[], now?: Date): Block[]`
  - `type UserRole = 'student' | 'staff' | 'board' | 'admin'`
  - `ROLE_DISCOUNT: Record<UserRole, number> = { student: 0, staff: 0.2, board: 1, admin: 1 }`
  - `priceQuote(items: { ratePhp: number | null }[], role: UserRole): { subtotal: number; discount: number; total: number }`, where a null rate counts as 0, and values are rounded to 2 decimals
  - `formatPhp(n: number): string`, e.g. `'₱180.00'`
  - `timeRangeLabel(startIso: string, endIso: string): string`

- [ ] **Step 1: Write the failing tests.**
  - `time.test.ts`:
    - `manilaToday(new Date('2026-11-21T16:30:00Z'))` → `'2026-11-22'`.
    - `bookingDates(new Date('2026-11-21T02:00:00Z'))` has length 14; `[0]` is `{ iso:'2026-11-21', day:'SAT', isWeekend:true, isToday:true }`; `[2].iso === '2026-11-23'` with `day:'MON'` and `isWeekend:false`.
  - `schedule.test.ts`, with weekday hours `{weekday:1, opens:'19:00', closes:'23:00', blockMinutes:120}`:
    - `blocksFor('2026-11-23', hours, new Date('2026-11-23T00:00:00Z'))` → 2 blocks, `[0].start === '2026-11-23T19:00:00+08:00'`, `[0].label === '7:00–9:00 PM'`, `[1].label === '9:00–11:00 PM'`, both `isPast:false`.
    - The same date at `new Date('2026-11-23T13:30:00Z')` (21:30 Manila) → `[0].isPast === true` and `[1].isPast === true`, because a block that has already started counts as past.
    - A weekend row `09:00–23:00` → 7 blocks; `[6].label === '9:00–11:00 PM'`.
    - A weekday with no row for that weekday → `[]`.
  - `pricing.test.ts`:
    - `priceQuote([{ratePhp:180},{ratePhp:180}], 'student')` → `{subtotal:360, discount:0, total:360}`.
    - `'staff'` → `{subtotal:360, discount:72, total:288}`.
    - `'board'` → total 0.
    - `[{ratePhp:null}]` → all 0.
    - `formatPhp(288)` → `'₱288.00'`.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL (modules missing).
- [ ] **Step 3:** Implement the functions using `Intl.DateTimeFormat('en-US', { timeZone: TZ, ... })` for Manila parts. Build block ISO strings by string concatenation with the `+08:00` offset (Manila has no DST). `isPast` = `now >= start`.
- [ ] **Step 4:** Run `npm test`. Expected: all pass.
- [ ] **Step 5:** Commit `feat: manila time, block schedule and pricing helpers`.

### Task 3: Database schema, RLS, seed

**Files:**
- Create: `supabase/migrations/20261121000001_schema.sql`, `supabase/seed.sql`, `supabase/tests/database/01_rls.test.sql`
- Generate: `src/lib/database.types.ts`

**Interfaces:**
- Produces: enums, tables and columns exactly as in spec §5.5, and the profile trigger from §5.5. Seed facilities exactly as in the §5.2 table (slugs `basketball`, `volleyball`, `pickleball-1`, `pickleball-2`, `pickleball-3`, `football`). Hours as in §5.3: Mon–Fri `19:00–23:00` and Sat–Sun `09:00–23:00` for every facility except football, which gets no rows.
- Seed users (local only, created through `auth.users` inserts with `crypt()` passwords, all with password `password123`):
  - `student@usp.test` (Alex Santos, student)
  - `student2@usp.test` (Jamie Reyes, student)
  - `staff@usp.test` (staff)
  - `admin@usp.test` (admin)

- [ ] **Step 1: Write the failing pgTAP test** `01_rls.test.sql`. Wrap it in `begin; select plan(N); ... select * from finish(); rollback;`, setting `request.jwt.claims` / `role authenticated` to impersonate. Assertions:
  - `has_table` for every §5.5 table.
  - Anon can select 6 facilities.
  - Student A's `select count(*) from reservations` returns only their own rows. Insert one reservation as admin through SQL for student B first.
  - A student can't `update profiles set role='admin'` on themselves: 0 rows affected, or throws.
  - A student can't select from `audit_log`: 0 rows.
  - A new `auth.users` insert creates a `profiles` row with role `student`.
- [ ] **Step 2:** Run `npx supabase test db`. Expected: FAIL (no tables).
- [ ] **Step 3:** Write the migration:
  - enums
  - tables with FKs and `on delete cascade` from items to reservations
  - `updated_at` trigger
  - `handle_new_user()` trigger (`security definer`, `set search_path = ''`)
  - `alter table ... enable row level security` on all tables
  - the policies from spec §5.5
  - `grant select on facilities, facility_hours to anon, authenticated`
  - `grant select on facility_blocks, reservations, reservation_items, check_in_tokens, profiles to authenticated`
  - `grant update (full_name) on profiles to authenticated`
  - a helper `public.is_admin() returns boolean` (`security definer`, `stable`) used by policies
- [ ] **Step 4:** Write `seed.sql`, then run `npm run db:reset && npm run db:test`. Expected: all RLS tests pass.
- [ ] **Step 5:** Run `npm run db:types`. Expected: `src/lib/database.types.ts` contains `facilities` and the `reservation_status` enum.
- [ ] **Step 6:** Commit `feat(db): schema, rls, seed`.

### Task 4: Booking rules in SQL

**Files:**
- Create: `supabase/migrations/20261121000002_booking_fns.sql`, `supabase/tests/database/02_booking.test.sql`

**Interfaces:**
- Produces (all `security definer`, `set search_path = ''`; `grant execute ... to authenticated`, with `get_availability` granted to `anon` too):
  - `create_reservation(p_booking_date date, p_items jsonb /*[{facility_id, start, end}]*/, p_payment_ref text default null) returns table(id uuid, code text, total_php numeric)`
  - `get_availability(p_date date) returns table(facility_id uuid, slug text, block_start timestamptz, block_end timestamptz, state text)`, where `state` is one of `'open' | 'held' | 'booked' | 'blocked' | 'past' | 'closed'`. "held" means pending, "booked" means approved. It never returns user data.
  - `decide_reservation(p_id uuid, p_decision public.reservation_status, p_note text default null) returns void`. Admin only, decision is `approved` or `rejected`. On approval it inserts `check_in_tokens(token = encode(gen_random_bytes(16),'hex'))`.
  - `cancel_reservation(p_id uuid) returns void`. Owner or admin; only `pending`/`approved`; only before the earliest item start.
  - `verify_payment(p_id uuid) returns void`. Admin; sets `payment_status = 'verified'`.
  - `create_block(p_facility_id uuid, p_start timestamptz, p_end timestamptz, p_reason text) returns uuid`. Admin; raises `BLOCK_CONFLICT: <codes>` if active items overlap.
  - `check_in(p_token text) returns uuid`. Admin; only approved reservations on today's Manila date; sets `checked_in_at` and marks the reservation `completed`.
  - Error messages: the raise text starts with one of these codes, which later tasks map:
    `NOT_SIGNED_IN, NOT_ALLOWED, FACILITY_UNAVAILABLE, OUTSIDE_HOURS, OUT_OF_WINDOW, PAST, LIMIT_EXCEEDED, BLOCKED, BLOCK_CONFLICT, BAD_STATE, EMPTY`. An overlap surfaces as SQLSTATE `23P01`.
  - `reservations.code` comes from a sequence: `'USP-' || to_char(p_booking_date,'MMDD') || '-' || lpad(nextval % 1000, 3, '0')`.
  - `payment_status` starts as `not_required` when the total is 0. Otherwise it is `submitted` when `p_payment_ref` is non-empty, else `unpaid`.
  - All writes insert an `audit_log` row (`action` in `reservation.create|approve|reject|cancel|payment.verify|block.create|check_in`).

- [ ] **Step 1: Write the failing pgTAP tests** `02_booking.test.sql`. Never hardcode a calendar date, because the tests must pass on any day. Compute the test weekday as next week's Monday in Manila, which is always inside the 14-day window: `select (date_trunc('week', (now() at time zone 'Asia/Manila')::date + 7))::date` into a temp table, and build all ranges from it with `+08:00`. "20 days ahead" means `+ 20` from Manila today.
  - Student A books basketball 19–21: returns a code matching `^USP-\d{4}-\d{3}$`, `total_php = 180.00`, and a `pending` item.
  - Student B books the same basketball 19–21 → `throws_ok(..., '23P01')`.
  - Student B books pickleball-2 19–21 → ok, total 0, `payment_status = 'not_required'`.
  - Student B books pickleball-1 19–21 → ok.
  - Football → throws `FACILITY_UNAVAILABLE%`.
  - Basketball 17–19 on a weekday → throws `OUTSIDE_HOURS%`.
  - A date 20 days ahead → throws `OUT_OF_WINDOW%`.
  - Basketball 19–21 + 21–23 + a duplicate in one call → throws `LIMIT_EXCEEDED%`.
  - The `staff@usp.test` session books volleyball 21–23 → `total_php = 120.00`.
  - Admin rejects A's reservation → B can now book basketball 19–21.
  - A student calling `decide_reservation` → throws `NOT_ALLOWED%`.
  - Admin `create_block` on volleyball over the staff booking → throws `BLOCK_CONFLICT%`.
  - Admin `create_block` on pickleball-3 19–23, then a student books pickleball-3 19–21 → throws `BLOCKED%`.
  - `get_availability(<test monday>)` → basketball 19:00 `held`, pickleball-3 both `blocked`, football `closed`, and no `user_id` column exists.
  - Approve → `check_in_tokens` row exists; `cancel_reservation` by a non-owner student → `NOT_ALLOWED%`.
- [ ] **Step 2:** Run `npm run db:test`. Expected: FAIL.
- [ ] **Step 3:** Write the migration:
  - `create extension if not exists btree_gist`
  - the `no_overlap` exclusion constraint from spec §5.5
  - the functions above. Validation order inside `create_reservation`: auth → empty → window (`p_booking_date` between Manila today and today + 13) → each item's facility status → hours match (`start`/`end` equal a generated block for that weekday) → past (`start <= now()`) → blocks → limit (≤ 2 items per facility per user per date, counting existing active items) → price (`rate_php * (1 - discount)` per item, with the discount from the caller's role per `ROLE_DISCOUNT`) → insert.
- [ ] **Step 4:** Run `npm run db:reset && npm run db:test`. Expected: all pass. Then run `npm run db:types`.
- [ ] **Step 5:** Commit `feat(db): booking functions and double-booking constraint`.

### Task 5: Supabase clients, proxy, auth DAL, sign-in/up, remove demo roles

**Files:**
- Create: `src/lib/supabase/server.ts`, `src/lib/supabase/client.ts`, `src/proxy.ts`, `src/lib/auth/dal.ts`, `src/app/(auth)/login/page.tsx`, `src/app/(auth)/signup/page.tsx`, `src/app/(auth)/actions.ts`, `src/app/account/page.tsx`
- Modify: `src/app/layout.tsx`, `src/components/BrandHeader.tsx`, `src/app/admin/layout.tsx`
- Delete: `src/components/user-provider.tsx`, `src/components/demo-switcher.tsx`
- Test: `tests/unit/auth-actions.test.ts`

**Interfaces:**
- Produces:
  - `createClient(): Promise<SupabaseClient<Database>>` (server, `await cookies()`)
  - `createBrowserSupabase(): SupabaseClient<Database>`
  - `type SessionUser = { id: string; email: string; fullName: string; role: UserRole }`
  - `getUser(): Promise<SessionUser | null>` (React `cache`)
  - `requireUser(next?: string): Promise<SessionUser>`, which redirects to `/login?next=...`
  - `requireAdmin(): Promise<SessionUser>`, which redirects to `/` for non-admins
  - Actions:
    - `signIn(prev, formData)` and `signUp(prev, formData)`, both returning `{ error?: string }`
    - `signOut()`
    - `validateSignup({ email, password, fullName }, allowedDomain?: string): string | null`, a pure function exported for tests
- `BrandHeader` receives the `user: SessionUser | null` prop from `layout.tsx`. It shows "Sign in" or the user's first name plus a menu (Account, Sign out). The Admin link appears only when `role === 'admin'`.

- [ ] **Step 1: Write the failing test.** `validateSignup` returns:
  - `'Use your school email (@usp.edu.ph).'` for `a@gmail.com` when `allowedDomain = 'usp.edu.ph'`
  - `'Password needs at least 8 characters.'` for a 7-char password
  - `'Add your name.'` for a blank name
  - `null` for valid input
  - `null` for `a@gmail.com` when `allowedDomain` is empty
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement the clients following the `@supabase/ssr` Next.js pattern.
  - `proxy.ts` refreshes the session through `supabase.auth.getUser()` and redirects unauthenticated requests on `/booking`, `/passes`, `/account` and `/admin` to `/login?next=<path>`. Matcher excludes `_next/static`, `_next/image`, images and `favicon.ico`.
  - The login and signup pages reuse the existing visual language: cream page, `ink-button`, `page-heading`. Inputs have labels and no decorative icons.
  - After sign-in, redirect to `next` or `/`.
  - Replace `UserProvider` and `DemoSwitcher` in `layout.tsx`.
  - `admin/layout.tsx` becomes a server component calling `requireAdmin()`.
- [ ] **Step 4:** Run `npm test`. Expected: pass. Manual check: `npm run dev`, sign in as `admin@usp.test`, and the header shows the Admin link; sign out, open `/admin`, and you are redirected to `/login?next=/admin`.
- [ ] **Step 5:** Commit `feat(auth): supabase auth, proxy, dal; remove demo role switcher`.

### Task 6: Data layer and live homepage

**Files:**
- Create: `src/lib/data/facilities.ts`, `src/lib/facility-art.ts`
- Modify: `src/app/page.tsx` (split it: a server `page.tsx` fetches, and a client `home-view.tsx` holds the current markup), `src/app/not-found.tsx` (minimal restyle now; physics comes in Task 17)
- Delete: `src/lib/facilities.ts`
- Test: `tests/unit/facility-summary.test.ts`

**Interfaces:**
- Produces:
  - `type FacilityRow = Database['public']['Tables']['facilities']['Row']`
  - `listFacilities(): Promise<FacilityRow[]>`, ordered by `sort`
  - `getAvailability(dateIso: string): Promise<AvailabilityRow[]>`, where `AvailabilityRow = { facility_id: string; slug: string; block_start: string; block_end: string; state: 'open'|'held'|'booked'|'blocked'|'past'|'closed' }`
  - `summarizeForCards(facilities: FacilityRow[], rows: AvailabilityRow[]): CardSummary[]`, where `CardSummary = { group: 'basketball'|'volleyball'|'pickleball'|'football'; name: string; location: string; rateLabel: string; openToday: number; bookable: boolean; href: string | null }`. Pickleball 1–3 merge into one card, with `location` from court A and the open count summed.
  - `facilityArt: Record<'basketball'|'volleyball'|'pickleball'|'football', StaticImageData>`

- [ ] **Step 1: Write the failing test** for `summarizeForCards`:
  - It returns 4 cards in the order basketball, volleyball, pickleball, football.
  - Pickleball `openToday` = the sum of `open` rows across `pickleball-1..3`.
  - Basketball `rateLabel === '₱180 / 2 hrs'`.
  - Pickleball `rateLabel === 'Free'`.
  - Football is `{ bookable: false, href: null, rateLabel: 'Schedule pending' }`.
  - The status label text is computed in the view: `openToday === 0` gives `'Full today'`, 1 gives `'1 open slot'`, and n gives `'n open slots'`.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement the function. The homepage server component calls `listFacilities()` and `getAvailability(manilaToday())` and passes the summaries to the view. The football card's circle-arrow is replaced by muted text "Ask facility staff" (bug 2). Remove "Frontend demo · August 2026" from the footer and show `© {year} USP Reservations`.
- [ ] **Step 4:** Run `npm test`. Manual check: the homepage shows real counts; book something in Task 7 later and the count drops.
- [ ] **Step 5:** Commit `feat: live facility cards on homepage`.

### Task 7: Live booking flow

**Files:**
- Modify: `src/app/booking/page.tsx` (server: `requireUser`, dates, facilities, hours, availability for the selected date via search params `?facility=&date=`), `src/app/booking/booking-flow.tsx` (client; keep markup and classes)
- Create: `src/app/booking/actions.ts`, `src/lib/booking-errors.ts`
- Test: `tests/unit/booking-errors.test.ts`, `tests/unit/booking-action.test.ts`

**Interfaces:**
- Consumes: `bookingDates`, `blocksFor`, `priceQuote`, `formatPhp`, `getAvailability`, `requireUser`, `getUser`, and the SQL `create_reservation`.
- Produces:
  - `submitReservation(input: { bookingDate: string; items: { facilityId: string; start: string; end: string }[]; paymentRef?: string }): Promise<{ ok: true; code: string; total: number } | { ok: false; error: string }>`
  - `mapBookingError(e: { code?: string; message?: string }): string`

- [ ] **Step 1: Write the failing tests.**
  - `mapBookingError`:
    - `{code:'23P01'}` → `'Someone just took that slot. Pick another time.'`
    - `'FACILITY_UNAVAILABLE…'` → `'This facility is not taking bookings yet.'`
    - `'OUTSIDE_HOURS…'` → `'That time is outside opening hours.'`
    - `'OUT_OF_WINDOW…'` → `'You can book up to 14 days ahead.'`
    - `'PAST…'` → `'That time has already started.'`
    - `'LIMIT_EXCEEDED…'` → `'You can book up to 4 hours per court per day.'`
    - `'BLOCKED…'` → `'That court is closed for maintenance then.'`
    - `'NOT_SIGNED_IN…'` → `'Please sign in again.'`
    - anything else → `'Something went wrong. Try again.'`
  - `submitReservation` with the Supabase server module mocked through `vi.mock('@/lib/supabase/server')`:
    - no session → `{ ok:false, error:'Please sign in again.' }` (Review Focus 4)
    - an RPC error `23P01` → the mapped message
    - success → `{ ok:true, code:'USP-1130-001', total:180 }`
    - it calls `revalidatePath('/booking')` and `revalidatePath('/passes')` (mock `next/cache`)
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement the flow. The flow keeps today's UI structure, with these changes:
  - **Facility row:** shows all 4 groups. Football renders disabled, labelled "Schedule pending".
  - **Pickleball courts:** the chips use real facility ids.
  - **Dates:** they come from the server, so there is no hardcoded fallback (bug 16). Changing the date navigates with `router.replace('?facility=..&date=..')` so availability refetches. If the cart isn't empty, a `sonner` toast with Undo appears before clearing (bug 5).
  - **Slots:** they come from `blocksFor`, merged with availability. `held` shows "Held", `booked` "Booked", `blocked` "Closed", and `past` hides the row. The meta line reads "Unavailable · held by another request" for held and booked.
  - **Summary:** lines per court come from `priceQuote` with the session role. "Total" becomes "Total due". The discount label is `Staff rate` / `Board` / `Facility desk`.
  - **Payment:** paid courts show a "Payment reference (optional)" input with helper text "GCash or receipt number. Staff will verify it."
  - **Submit:** calls `submitReservation` inside `useTransition`. The button is disabled while pending.
  - **Success screen:** the reservation code, "Total due", and "Waiting for staff review" (admins see "Confirmed"). Remove "demo" copy everywhere (bug 17).
  - Remove `sessionStorage` entirely.
- [ ] **Step 4:** Run `npm test`. Manual check: as `student@usp.test`, book basketball on the next weekday, 7–9 PM. Then, as `student2@usp.test`, the same block shows "Held".
- [ ] **Step 5:** Commit `feat: live booking with server pricing and availability`.

### Task 8: Passes (real reservations, QR, save, cancel)

**Files:**
- Create: `src/lib/data/reservations.ts`, `src/app/passes/pass-view.tsx`, `src/app/passes/actions.ts`
- Modify: `src/app/passes/page.tsx` (becomes a server component)
- Test: `tests/unit/passes-grouping.test.ts`

**Interfaces:**
- Produces:
  - `type ReservationStatus = Database['public']['Enums']['reservation_status']` and `type PaymentStatus = Database['public']['Enums']['payment_status']`, exported from `src/lib/data/reservations.ts`
  - `type ReservationView = { id: string; code: string; status: ReservationStatus; bookingDate: string; items: { facilityName: string; label: string; start: string; end: string }[]; totalPhp: number; paymentStatus: PaymentStatus; checkInToken: string | null }`
  - `listMyReservations(): Promise<ReservationView[]>`
  - `splitUpcoming(list: ReservationView[], now?: Date): { upcoming: ReservationView[]; history: ReservationView[] }`. Upcoming means the status is pending or approved and the last item has not ended. Upcoming is sorted ascending by start; history descending.
  - `cancelReservation(id: string): Promise<{ ok: boolean; error?: string }>`
  - `type QueueItem = ReservationView & { userName: string; userRole: UserRole; paymentRef: string | null; createdAt: string }`
  - `listQueue(filter: 'all' | ReservationStatus, q?: string): Promise<QueueItem[]>`. Admin RLS returns everything; `q` matches code or user name (case-insensitive).
  - `getByToken(token: string): Promise<(QueueItem & { checkedInAt: string | null }) | null>`

- [ ] **Step 1: Write the failing test** for `splitUpcoming` with 4 fixtures (approved future, pending future, approved past, rejected future). Expected: upcoming = [pending-future, approved-future] in start order; history = [rejected-future, approved-past]. A rejected reservation is never upcoming.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement it, keeping the existing pass card and QR card markup:
  - **Status sticker:** reads PENDING REVIEW / CONFIRMED / DECLINED / CANCELLED / CHECKED IN.
  - **QR:** the decorative `.qr-matrix` is replaced by `QRCode.toString(`${SITE_URL}/verify/${token}`, { type:'svg', margin:1, color:{ dark:'#17171a', light:'#ffffff' } })`, shown only when approved. Otherwise show "Your code appears once staff approve this request."
  - **Save pass image:** `toPng(passRef)` from `html-to-image`, downloaded as `<code>.png`.
  - **Cancel:** a "Cancel request" text button with a confirm dialog that calls `cancelReservation`.
  - **History:** paginated at 10 per page from real data.
  - **Empty state:** "No bookings yet", one line, and an `ink-button` "Reserve a court".
  - Remove the demo disclaimer and the unused `Clock3` (bug 14).
- [ ] **Step 4:** Run `npm test && npm run lint`. Expected: no errors. Manual check: an approved booking shows a scannable QR; scanning it with a phone opens `/verify/<token>`.
- [ ] **Step 5:** Commit `feat: real passes with qr, save image and cancel`.

### Task 9: Admin desk, courts calendar, blocks, check-in

**Files:**
- Modify: `src/app/admin/page.tsx` (server: `requireAdmin`, `listQueue`, `getAvailability` for `?date=`)
- Create: `src/app/admin/admin-desk.tsx`, `src/app/admin/courts-calendar.tsx`, `src/app/admin/block-form.tsx`, `src/app/admin/actions.ts`, `src/app/verify/[token]/page.tsx`, `src/app/verify/[token]/actions.ts`
- Test: `tests/unit/calendar-grid.test.ts`

**Interfaces:**
- Consumes: SQL `decide_reservation`, `verify_payment`, `create_block` and `check_in`; plus `listQueue` and `getByToken`.
- Produces:
  - `decideReservation(id: string, decision: 'approved'|'rejected', note?: string)`, returning `{ ok: boolean; error?: string }`
  - `verifyPayment(id: string)`, same return type
  - `createBlock(input: { facilityId: string; date: string; blockStarts: string[]; reason: string })`. Consecutive blocks merge into one range. On `BLOCK_CONFLICT` it returns the error "These requests overlap: USP-…" with the codes.
  - `checkIn(token: string)`, same return type
  - `buildCalendarGrid(facilities: FacilityRow[], rows: AvailabilityRow[], queue: QueueItem[]): { columns: string[] /*block labels*/; rows: { facility: string; cells: { state: AvailabilityRow['state']; reservationCode?: string }[] }[] }`

- [ ] **Step 1: Write the failing test** for `buildCalendarGrid` with a weekday fixture:
  - columns = `['7:00–9:00 PM','9:00–11:00 PM']`
  - 6 rows in `sort` order
  - basketball cell 0 = `{state:'held', reservationCode:'USP-1130-001'}`
  - every football cell is `closed`
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement it, keeping the current admin rail and queue styling:
  - **Rail:** "Good evening, Coach." becomes `Facility desk` and the date.
  - **Queue:** keeps the filters and search, plus a payment column with a "Verify" button when `submitted`. Reject asks for an optional note.
  - **Calendar:** "Tonight at a glance" becomes the courts calendar with a date picker (bug 12). Clicking a held or booked cell scrolls to and highlights that request row; clicking an open cell pre-fills the block form.
  - **Block form:** facility, date, blocks, reason.
  - **Audit:** the last 20 audit rows.
  - **`/verify/[token]`:** admins see the reservation plus a "Check in" button. Non-admins see "Show this pass at the facility desk." An invalid token shows "This pass isn't valid."
- [ ] **Step 4:** Run `npm test`. Manual check:
  - As admin, approving a request makes the student's pass show the QR.
  - Blocking pickleball-3 makes it show "Closed" in booking.
  - Check-in marks the booking CHECKED IN.
- [ ] **Step 5:** Commit `feat(admin): live queue, courts calendar, blocks, check-in`.

### Task 10: Mobile menu, accessibility, copy cleanup

**Files:**
- Modify: `src/components/BrandHeader.tsx`, `src/app/globals.css`, `src/components/SmoothScroll.tsx` (moved to `src/components/motion/SmoothScroll.tsx`)
- Delete: `structure.txt`

- [ ] **Step 1:** The mobile menu button opens a sheet with the nav links, the Admin link if allowed, Account/Sign in, and "Reserve now". The button gets `aria-expanded` and `aria-controls`; Escape closes the sheet, and focus returns to the button (bug 13).
- [ ] **Step 2:** In `globals.css`, raise every `font-size` below 12px to 12px (`8px`, `9px`, `10px`, `11px`, including the mobile media query). Keep everything else.
- [ ] **Step 3:** Set Lenis to `respectReducedMotion: true` (bug 15). Give the hero sticker `alt` text names like "Basketball court sticker". Check that every icon-only button has `aria-label`.
- [ ] **Step 4:** Run `npm run lint && npx tsc --noEmit && npm run build`. Expected: 0 errors. `<img>` warnings are allowed only for the sticker PNGs used by motion components. Then run `grep -ri "demo" src/` and expect no UI string hits.
- [ ] **Step 5:** Commit `fix: mobile menu, readable sizes, reduced motion, copy`.

---

## Phase B: Motion (spec §6)

### Task 11: Motion foundation and photos

**Files:**
- Create: `src/components/motion/gsap.ts`, `src/app/credits/page.tsx`, `public/photos/*.jpg`
- Modify: `src/components/motion/SmoothScroll.tsx`, `src/app/layout.tsx`

**Interfaces:**
- Produces:
  - `gsap.ts` registers `ScrollTrigger`, `SplitText`, `Physics2DPlugin`, `Draggable` and `InertiaPlugin` once (client only), and exports `{ gsap, ScrollTrigger, SplitText }` plus `MOTION_OK = '(prefers-reduced-motion: no-preference)'`.
  - `SmoothScroll` sets up `lenis.on('scroll', ScrollTrigger.update)` and `gsap.ticker.add(t => lenis.raf(t * 1000))`, with `gsap.ticker.lagSmoothing(0)`.

- [ ] **Step 1:** Download the 5 photos from the Pexels links in spec §6 at 1600 px wide (`?auto=compress&cs=tinysrgb&w=1600`) into `public/photos/` with the exact filenames from the §6 table. `/credits` lists photographer, title and Pexels URL for each, and is linked from the footer.
- [ ] **Step 2:** Implement `gsap.ts` and the Lenis/ScrollTrigger sync.
- [ ] **Step 3:** Run `npm run build`. Expected: success. Manual check: the scroll still feels the same, and `/credits` renders.
- [ ] **Step 4:** Commit `chore(motion): gsap setup, lenis sync, pexels photos + credits`.

### Task 12: M1 hero headline and M8 text roll

**Files:**
- Create: `src/components/motion/HeroHeadline.tsx`, `src/components/motion/TextRoll.tsx`
- Modify: `src/app/home-view.tsx`, `src/components/BrandHeader.tsx`

**Interfaces:**
- `HeroHeadline({ id: string })` renders the existing `<h1 id>BOOK<br/><em>YOUR</em> COURT.</h1>` markup.
- `TextRoll({ children: string; as?: 'span' })` wraps link and button labels.

- [ ] **Step 1:** M1: `useGSAP` plus `SplitText.create(h1, { type:'chars', mask:'chars', autoSplit:true })`. Chars come `from { yPercent: 110, scale: 0.6, rotate: gsap.utils.random(-12, 12) }` with `stagger: 0.03`, `ease: 'back.out(2)'`, duration 0.7. "YOUR" chars animate `color` from `#f5a93b` to `#fff`. Wrap it in `gsap.matchMedia().add(MOTION_OK, ...)`. With no motion, the markup is untouched.
- [ ] **Step 2:** M8: duplicate the label into two stacked faces, each split into chars. On `pointerenter` and `focus`, chars `yPercent: -100`, `stagger: 0.015` from the side entered (`from: 'start' | 'end'` by pointer x versus element centre), `ease: 'power3.out'`, duration 0.4. The text stays one accessible string (`aria-label` on the wrapper; faces are `aria-hidden`). Apply it to the nav links and the "Reserve now" CTA.
- [ ] **Step 3:** Manual check at desktop and with DevTools "prefers-reduced-motion: reduce": the heading is visible immediately and nothing animates.
- [ ] **Step 4:** Commit `feat(motion): hero split-text drop and text roll hover`.

### Task 13: M2 hero Sticker Peel

**Files:**
- Install: `npx shadcn@latest add @react-bits/StickerPeel-TS-TW` (add the `@react-bits` registry to `components.json` if the CLI asks)
- Create: `src/components/motion/HeroStickers.tsx`
- Modify: `src/app/home-view.tsx`, `src/app/globals.css` (only the positioning wrappers)

**Interfaces:**
- `HeroStickers({ stickers: { key: 'basketball'|'volleyball'|'pickleball'|'football'; src: string; alt: string; className: string /*existing .hero-sticker--* class*/ }[] })`

- [ ] **Step 1:** Install the component and read its props. It is WebGL; check its licence file and keep any notice it requires.
- [ ] **Step 2:** Render each sticker in an absolutely positioned wrapper using the existing `.hero-sticker--ball|volley|paddle|football` positions and rotations. Use gloss finish, `draggable`, bounded by the `.hero-poster` element, `aria-label={alt}`, focusable. Load it with `next/dynamic(..., { ssr:false })` and render the plain `<img>` as the loading and no-WebGL fallback. Under `prefers-reduced-motion: reduce`, render the plain `<img>`s (static, still visible).
- [ ] **Step 3:** Manual check: the hero renders as today, hover peels the nearest edge, drag-and-throw stays inside the hero, the hero copy and CTA stay clickable (no wrapper covers them), and mobile and reduced motion show static stickers.
- [ ] **Step 4:** Commit `feat(motion): peelable hero stickers`.

### Task 14: M3 sticker headings and M4 facility fan

**Files:**
- Install: `npx shadcn@latest add @react-bits/BounceCards-TS-TW` (reference only)
- Create: `src/components/motion/StickerHeading.tsx`, `src/components/motion/FacilityFan.tsx`
- Modify: `src/app/home-view.tsx`

**Interfaces:**
- `StickerHeading({ children: ReactNode; stickers: StaticImageData[] })`
- `FacilityFan({ children: ReactNode /* the existing .facility-card articles */ })`

- [ ] **Step 1:** M3: wrap "home court." in a `<button className="sticker-heading" aria-label="Show another sport">`. Each click or Enter shows the next sticker beside the word: the previous one scales to 0 (0.2s); the new one comes `fromTo { scale:0, rotate:-20 } → { scale:1, rotate: random(-10,10) }` with `ease:'elastic.out(1.2,0.8)'`, duration 1. The first sticker shows statically on load.
- [ ] **Step 2:** M4: read the installed BounceCards source for its tween values, and apply the same logic to our grid. On ScrollTrigger enter (`start: 'top 75%'`, once), cards go `from { y: 80, scale: 0.6, opacity: 0 }` with `stagger: 0.08`, `ease: 'elastic.out(1, 0.8)'`, ending at their existing CSS tilts. On card hover, the hovered card animates to `rotate:0, y:-10`, siblings push `x: ±16` away, and on leave everything returns. Only at `min-width: 981px`; below that, a single fade-and-rise.
- [ ] **Step 2b:** Card photos (owner-picked): each `.facility-card__media` gets a `next/image` layer under the sticker: basketball → `basketball-blue-court.jpg`, volleyball → `volleyball-indoor.jpg`, pickleball → `pickleball-shadows.jpg`. Football has no photo. The photo sits at `opacity: 0` and fades to 1 (0.3s) on card hover or focus, while the sticker stays on top. Without hover (touch), the photo shows at `opacity: .35` behind the sticker so the art stays readable.
- [ ] **Step 3:** Manual check: there are no layout jumps, the card links still work, and keyboard focus on a card's arrow triggers the same straighten.
- [ ] **Step 4:** Commit `feat(motion): elastic sticker heading and bouncing facility fan`.

### Task 15: M5 gravity photo trail

**Files:**
- Create: `src/components/motion/GravityTrail.tsx`
- Modify: `src/app/home-view.tsx` (wrap `#facilities`)

**Interfaces:**
- `GravityTrail({ images: string[] /* /photos/*.jpg */; children: ReactNode })`

- [ ] **Step 1:** Follow the Codrops "Gravity-Based Mouse Trail" tutorial. Track the pointer distance and spawn every 120 px moved. Use a pool of 8 absolutely positioned `<img>` (220 px wide, 6px radius, 2px ink border, matching the card style) cycling through the 5 photos.
  - Each spawns at the pointer with `scale: 0 → 1` (0.25s).
  - Then it falls to the section bottom with `y` and `ease:'bounce.out'`, duration 1.1.
  - Then it fades out (0.3s).
  - The layer sits behind the cards (`z-index: 0`, cards `z-index: 1`) with `pointer-events: none`.
  - It only runs under `(hover: hover) and (pointer: fine)` plus `MOTION_OK`.
  - Images get `alt=""` and `aria-hidden`.
- [ ] **Step 2:** Manual check: moving across the section rains photos behind the cards, card clicks still work, and nothing appears on touch.
- [ ] **Step 3:** Commit `feat(motion): gravity photo trail on facilities`.

### Task 16: M6 click sparks and M7 confetti

**Files:**
- Install: `npx shadcn@latest add @react-bits/ClickSpark-TS-TW`
- Create: `src/components/motion/Sparks.tsx`, `src/components/motion/confetti.ts`
- Modify: `src/app/booking/booking-flow.tsx`, `src/app/admin/admin-desk.tsx`

**Interfaces:**
- `Sparks({ children: ReactNode })` uses spark colour `#f5a93b` and the star shape if the component supports it (otherwise lines), with a size of about 12px.
- `fireConfetti(origin: HTMLElement): void`. A no-op under reduced motion.

- [ ] **Step 1:** Wrap the date row and the slot stack in `Sparks`.
- [ ] **Step 2:** `fireConfetti`, following the GSAP "Flair confetti" CodePen (MYYvaLy):
  - 60 absolutely positioned 8×12 px rects and circles appended to `document.body` at the origin's centre.
  - Colours `['#f5a93b','#5b7fe8','#17171a','#fffbf2']`.
  - `physics2D: { velocity: random(250, 650), angle: random(220, 320), gravity: 800 }`, `rotation: random(-720,720)`, duration 2.2.
  - Removed `onComplete`.
- [ ] **Step 3:** Call it on booking success (from the submit button) and when an admin approves (from the approve button), only after `ok: true`.
- [ ] **Step 4:** Manual check: one burst per success, nothing on error, and nothing under reduced motion.
- [ ] **Step 5:** Commit `feat(motion): click sparks and success confetti`.

### Task 17: M9 physics ball pile (footer and 404)

**Files:**
- Create: `src/components/motion/BallPile.tsx`
- Modify: `src/app/home-view.tsx` (inside `.site-footer`, above the footer text), `src/app/not-found.tsx`

**Interfaces:**
- `BallPile({ height?: number /*default 220*/ })`

- [ ] **Step 1:** Use `matter-js` with an `Engine` and static walls and floor sized to the container (rebuilt on resize through `ResizeObserver`). Add 4 circle bodies (radius 44) whose DOM elements are the existing sticker PNGs cropped round with `object-fit: cover; border-radius: 50%; border: 3px solid #17171a`. Drive the frame loop with `gsap.ticker`, syncing transforms.
  - **Drag:** a `MouseConstraint` bound to the container.
  - **Start:** balls drop in when the footer enters the viewport (ScrollTrigger, once).
  - **Pause:** the engine stops when the footer is offscreen.
  - **Keyboard:** each ball is a `<button aria-label="Toss the basketball">` and Enter applies a random upward force.
  - **Reduced motion:** the balls render resting in a row, static.
- [ ] **Step 2:** On 404, render the restyled not-found page (cream background, `page-heading`, `ink-button` "Back to courts") with `BallPile` below.
- [ ] **Step 3:** Manual check: balls fall, stack, and can be thrown; the CPU goes idle when you scroll away; the 404 works.
- [ ] **Step 4:** Commit `feat(motion): physics ball pile in footer and 404`.

### Task 18: M10 page transitions and M11 booking backdrop

**Files:**
- Create: `src/components/motion/PageTransition.tsx`, `src/components/motion/TransitionLink.tsx`
- Modify: `src/app/layout.tsx`, `src/components/BrandHeader.tsx`, primary CTAs, `src/app/booking/booking-flow.tsx`, `src/app/globals.css` (`.booking-page-intro` backdrop)

**Interfaces:**
- `TransitionLink(props: LinkProps & { children: ReactNode; className?: string })` is a drop-in for `next/link`.
- `PageTransition({ children })` renders a fixed cover `[data-transition-cover]` (marigold, 4px ink top border) plus `[data-reveal]` handling.

- [ ] **Step 1:** M10:
  - On a `TransitionLink` click with no modifier keys, the cover goes `yPercent: 100 → 0` (`expo.inOut`, 0.6), then `router.push(href)`.
  - When the pathname changes, the cover goes `yPercent: 0 → -100` (0.6), and `[data-reveal]` elements on the new page go `from { y: 24, opacity: 0 }` with stagger 0.06.
  - Under reduced motion it behaves like a normal `Link`.
  - Add `data-reveal` to page headings and intros.
  - The cover is `aria-hidden` and `pointer-events: none` when idle.
- [ ] **Step 2:** M11: `.booking-page-intro` gets `background-image: linear-gradient(rgba(23,23,26,.55), rgba(23,23,26,.55)), url(/photos/basketball-blue-court.jpg)` with `background-size: cover`. Its text turns cream (`#fffbf2`), the `h1 span` turns marigold, and the back link and eyebrow turn cream. Check contrast is ≥ 4.5:1 on the body copy.
- [ ] **Step 2b:** Owner-picked strip photos:
  - The homepage "Good to know" `.rules-strip` gets `campus-court-aerial.jpg` as a full-bleed background under a marigold overlay at `rgba(245,169,59,.88)`, so the strip still reads as marigold and the text stays ink.
  - The facilities intro paragraph about "7:00 PM to 11:00 PM" gets a small 3:2 framed `pickleball-night.jpg`, 240 px wide, 2px ink border and 4px ink offset like the cards, beside it on desktop and below it on mobile, with alt "Pickleball court lit up at night".
- [ ] **Step 3:** Manual check: navigating between home, booking and passes shows the wipe; browser back and forward still work; the booking intro is readable.
- [ ] **Step 4:** Commit `feat(motion): page transitions and booking photo backdrop`.

---

## Phase C: Proof and handoff

### Task 19: End-to-end tests and README

**Files:**
- Create: `tests/e2e/booking.spec.ts`, `tests/e2e/admin.spec.ts`, `tests/e2e/motion.spec.ts`, `tests/e2e/helpers.ts`
- Modify: `README.md`

**Interfaces:**
- Consumes: the seed users from Task 3. Run `npm run db:reset` before the suite (`globalSetup`).

- [ ] **Step 1: Write the e2e tests:**
  - `booking.spec.ts`:
    - signs in as `student@usp.test`
    - books basketball on the next weekday 7:00–9:00 PM
    - expects the success code `/USP-\d{4}-\d{3}/` and "Total due ₱180.00"
    - `/passes` shows PENDING REVIEW
    - as `student2@usp.test`, the same block shows "Held" and its button is disabled
  - `admin.spec.ts`:
    - as `admin@usp.test`, approves that request
    - as the student, the pass shows CONFIRMED and an `svg` QR
    - visiting `/verify/<token>` as admin and clicking "Check in" shows CHECKED IN
    - a non-admin visiting `/admin` lands on `/`
  - `motion.spec.ts` (Review Focus 5):
    - `test.use({ reducedMotion: 'reduce', viewport: { width: 390, height: 844 } })`
    - the home `h1` is visible with text "BOOK YOUR COURT."
    - 4 hero sticker images are visible
    - 4 facility cards are visible
    - footer ball buttons are visible
    - no `console.error` during load
- [ ] **Step 2:** Run `npm run test:e2e`. Expected: all pass.
- [ ] **Step 3:** Rewrite `README.md`, replacing the create-next-app text:
  - what the app does
  - prerequisites (Node 20+, Docker Desktop)
  - local setup (`npm ci`, `npx supabase start`, `.env.local` from `.env.example`, `npm run db:reset`, `npm run dev`)
  - test commands
  - seed accounts
  - promoting an admin (the SQL from spec §5.7)
  - deploying (Supabase cloud: `npx supabase link`, `npx supabase db push`, and the decision on turning off email confirmation; Vercel env vars)
  - the open questions for the school (spec §10)
- [ ] **Step 4:** Final gate: `npm test && npm run db:test && npm run lint && npx tsc --noEmit && npm run build && npm run test:e2e`. Expected: all green.
- [ ] **Step 5:** Commit `test: e2e coverage; docs: setup and deploy readme`.
