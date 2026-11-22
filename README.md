# USP Reservations

**Book a court in two taps. Get a pass with a QR code. Staff check you in at the door.**

USP Reservations is a sports facility booking site for a school. Students and staff sign in, see which courts are open this week, and send a reservation request. Facility staff approve requests, verify payments, close courts for maintenance and check people in by scanning the QR code on their pass.

![Home page on desktop](docs/verification-2026-11/home-1440.png)

## Features

- **Find a court.** Four facility cards, each with a photo, the rate and how many slots are open today.
- **Book in blocks.** Pick a court, a date and one or more two-hour blocks. Booking is live: a slot someone else is holding shows as held straight away.
- **Your pass.** Approved bookings get a pass with a real QR code and the reservation code.
- **Fair pricing.** Staff get 20% off; board members and facility staff book free. Prices are calculated in the database, never in the browser.
- **No double bookings.** Postgres enforces it with an exclusion constraint, so two people can never hold the same court at the same time.
- **Admin desk.** A request queue, an all-courts calendar, a form to block a court for maintenance, and an audit list.
- **Check-in.** Staff scan the pass QR code, which opens a verify page for the booking.

| Booking | Passes |
|---|---|
| ![Booking page](docs/verification-2026-11/booking-1440.png) | ![Passes page](docs/verification-2026-11/passes-1440.png) |

On a phone the same pages reflow into a single column with a bottom sheet menu:

<img src="docs/verification-2026-11/booking-390.png" alt="Booking page on a phone" width="260">

## Design

The site keeps a court-poster look: court blue, marigold and a black ink outline, with Fredoka headlines. Everything around it is quieter, so the booking flow stays easy to read.

- Cool neutral page surface, with tokens for court blue, marigold and ink in `src/app/globals.css`.
- Figtree for the interface, Fredoka for display, Orbitron for the hero headline, Space Mono for times, codes and prices.
- The home hero is a periwinkle poster: "Book Your Court" in gold Orbitron, with four real sport cutouts (basketball, pickleball ball, paddle, volleyball) that fly in from the corners with GSAP. The header fades in once the intro ends. Reduced motion shows the finished poster. Code: `src/components/motion/HeroCourt.tsx`.
- The header logo is the USPF seal, from uspf.edu.ph.
- Four real ball photos rest under "Good to know" and can be thrown anywhere on the page. Reduced motion shows a static row. The physics lives in `src/lib/ball-world.ts`.
- Menus, radio and checkbox groups and the cancel dialog are Base UI; the mobile drawer is Vaul; the live total animates with NumberFlow.
- A readability test enforces a 14px type floor and 16px paragraphs.

Design notes and the audit behind them: [docs/REDESIGN.md](docs/REDESIGN.md). Full index: [docs/README.md](docs/README.md).

## Tech stack

Next.js 16 (App Router) · Supabase (Auth, Postgres, Row Level Security) · Tailwind CSS v4 · GSAP · Base UI · Vaul · NumberFlow · Playwright · Vitest · pgTAP

## Getting started

### Prerequisites

- Node 20 or newer
- [Docker Desktop](https://www.docker.com/products/docker-desktop/), running. The Supabase CLI starts the local database in containers.

### Local setup

```bash
npm ci
npx supabase start          # prints the API URL and keys
cp .env.example .env.local  # then paste the URL and the anon key from the line above
npm run db:reset            # applies supabase/migrations, seed.sql and seed-dev.sql (test accounts)
npm run dev                 # http://localhost:3000
```

`.env.local` needs:

| Variable | What it is |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | `http://127.0.0.1:54321` locally |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | the anon or publishable key |
| `NEXT_PUBLIC_SITE_URL` | where the site runs. QR codes link to `<site>/verify/<token>` |
| `ALLOWED_EMAIL_DOMAIN` | optional, for example `usp.edu.ph`. Gives a friendly message on the sign-up form. Empty means anyone can sign up |

The app never uses the service-role key.

### Seed accounts (local and development only)

All use the password `password123`.

| Email | Role |
|---|---|
| `student@usp.test` | student (Alex Santos) |
| `student2@usp.test` | student (Jamie Reyes) |
| `staff@usp.test` | staff, 20% off |
| `admin@usp.test` | admin |

`seed-dev.sql` refuses to run on a database that has real users, but it does not protect an empty new project: never push it to production. Remove these accounts from any project that is reachable from the internet and holds real data.

## Tests

```bash
npm test          # unit tests (Vitest): time, schedule, pricing, errors, ball physics
npm run db:test   # database tests (pgTAP): RLS, double-booking, rules, decisions
npm run db:test:lite   # the same SQL tests in-process, no Docker (an approximation, see supabase/tests/lite)
npm run test:e2e  # browser tests (Playwright) against the running app
npm run lint && npx tsc --noEmit && npm run build
```

The e2e tests use the seed accounts and clean up after themselves by cancelling the bookings they make. They expect the dev server on port 3000, or start one.

Screenshots for the record: `SHOTS=1 npx playwright test tests/e2e/screenshots.spec.ts`.

## Administration

**Restricting sign-up to the school domain.** The form check above can be bypassed by calling Supabase Auth directly, so the real rule lives in the database. Set both: `ALLOWED_EMAIL_DOMAIN` (the friendly message) and the row below (the real gate). With only the env var, anyone can still sign up through the API. Turn the gate on with one row (SQL editor, or `psql` locally):

```sql
insert into public.app_settings values ('allowed_email_domain', 'usp.edu.ph');
-- and to turn it off again:
delete from public.app_settings where key = 'allowed_email_domain';
```

**Making someone an admin.** There is no admin sign-up. Promote a person once they have an account, in the Supabase SQL editor (or with `psql` locally):

```sql
update public.profiles set role = 'admin'
where id = (select id from auth.users where email = 'person@school.edu');
```

Roles are `student`, `staff`, `board` and `admin`. Only SQL can change a role.

## Deploying

1. Create a Supabase project, then link and push the schema:
   ```bash
   npx supabase link --project-ref <your-project-ref>
   npx supabase db push
   ```
   Never push `seed-dev.sql` (do not use `db push --include-seed`): it creates the test accounts above with a known password. Insert the facilities and hours from `seed.sql` by hand if the project is new.
2. Decide on email confirmation (Authentication, Providers, Email, "Confirm email"). It is off in the local `config.toml`. For a presentation, turn it off so sign-up works with no mail setup. For real use, keep it on and configure SMTP. The sign-up form shows "Check your email to confirm your account" when it is on.
3. Deploy to Vercel and set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_SITE_URL` (the Vercel URL, so QR codes link to the right place) and, if wanted, `ALLOWED_EMAIL_DOMAIN`.
4. Promote the first admin with the SQL above.

Times are always Asia/Manila, on the server and in SQL. Currency is PHP.

## Open questions for the school

The site ships with defaults. Each is a database value or a small change, not a rewrite. Confirm these before go-live.

- Football: schedule and rate. It shows "Schedule pending" and can't be booked until hours exist.
- Weekend hours (shipped as 09:00 to 23:00).
- Final rates (shipped as ₱180 basketball, ₱150 volleyball, pickleball free).
- Cancellation cutoff (shipped: any time before the block starts).
- Payment deadline (not enforced).
- Whether a pending request holds the slot (shipped: yes).
- Who may sign up (shipped: anyone, or the school domain with `ALLOWED_EMAIL_DOMAIN`).
- Maximum booking length (shipped: 2 blocks per court per person per day).
- Whether admins may override an existing reservation (not built: reject it, then book).

## Credits

Photos are from Pexels and Unsplash; see `/credits` in the app for photographer names and links. The sticker art is original to this site. The click sparks use Click Spark from [React Bits](https://reactbits.dev).
