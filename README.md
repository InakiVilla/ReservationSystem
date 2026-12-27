# USP Reservations

**Book a court in two taps. Get a pass with a QR code. Staff check you in at the door.**

USP Reservations is a sports facility booking site for a school. Students and staff sign in, see which courts are open this week, and send a reservation request. Facility staff approve requests, verify payments, close courts for maintenance and check people in by scanning the QR code on their pass.

![Home page: the Book Your Court poster](docs/screenshots-2026-11-24/home-hero.png)

![Pick a court: one tile per court](docs/screenshots-2026-11-24/home-courts.png)

## Features

- **Find a court.** Four court tiles, each with the rate and how many blocks are open today. A tile grows into its booking page, and the page shrinks back into the tile when you leave.
- **Book in blocks.** Pick a court, a day (drag the day strip or use the arrow) and one or more two-hour blocks. The times refresh on their own: a slot someone else takes shows as held within about 10 seconds.
- **See the court.** A box of court photos under the booking form: tap a photo to zoom, tap again for full screen.
- **Your pass.** A pending request shows its progress (sent, payment checked, staff approval, pass ready). An approved booking arrives as a box you open to reveal the QR code; "Save pass" downloads the whole pass as an image.
- **Fair pricing.** Staff get 20% off; board members and facility staff book free. Prices are calculated in the database, never in the browser.
- **No double bookings.** Postgres enforces it with an exclusion constraint, so two people can never hold the same court at the same time.
- **Admin desk.** A request queue that opens on what has waited longest, search by name, day or GCash reference, an all-courts calendar, a form to block a court for maintenance, and an audit list.
- **Check-in.** Staff scan the pass QR code, which opens a verify page for the booking. A code that was already scanned says so, and a wrong check-in can be undone the same day.

| Booking | Pass |
|---|---|
| ![Booking page in the court's color](docs/screenshots-2026-11-24/booking.png) | <img src="docs/screenshots-2026-11-24/pass.png" alt="A saved pass with its QR code" width="360"> |

| Admin desk | Sign in |
|---|---|
| ![Admin desk](docs/screenshots-2026-11-24/admin.png) | ![Sign in](docs/screenshots-2026-11-24/login.png) |

On a phone the same pages reflow into a single column with a bottom sheet menu:

<img src="docs/screenshots-2026-11-24/booking-phone.png" alt="Booking page on a phone" width="260"> <img src="docs/screenshots-2026-11-24/admin-phone.png" alt="Admin desk on a phone" width="260">

The previous interface is kept on the `archive/old-ui` branch (tag `old-ui-2026-11-23`); its screenshots are in `docs/verification-2026-11/`.

## Design

Soft and light, after a pastel dashboard look: a periwinkle-to-mint page, light tiles with 28px corners and no borders, pill buttons, and one near-black accent. The landing keeps its blue "Book Your Court" poster, with an intro done in CSS so it never waits for scripts.

- One typeface, Plus Jakarta Sans, for every word, the hero headline included.
- Components and theme are [Astryx](https://www.npmjs.com/package/@astryxdesign/core) (theme `usp` in `themes/usp`, light mode only). Page styles live in `src/app/shop.css`.
- Each court has a tint (basketball blue, volleyball mint, pickleball butter, football near-black). The booking page, its pass and the form's wave take that tint.
- Page changes play a blue cover with a spinning ball; forms wave into their busy or done view; buttons, day tiles, slots and rows answer the pointer. Everything rests under reduced motion.
- Inputs, menus, pagination, the form wave, the photo box, the pass box and the approval steps come from [easyui](https://easyui.site) (copied into `src/components/ui`).
- A readability test enforces a 14px type floor, 16px paragraphs and no all-caps text.

Design notes: [DESIGN.md](DESIGN.md) and [docs/README.md](docs/README.md).

## Tech stack

Next.js 16 (App Router) · Supabase (Auth, Postgres, Row Level Security) · Astryx · Tailwind CSS v4 · GSAP · Framer Motion · easyui · Base UI · Vaul · NumberFlow · Playwright · Vitest · pgTAP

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
| `GCASH_QR_SRC` | optional, the school's GCash QR image, for example `/gcash-qr.png` (put the file in `public/`). Without it the booking page shows GCash as coming soon and people pay at the desk |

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

Photos are from Pexels and Unsplash; see `/credits` in the app for photographer names and links. The court photos in the booking page are drawn placeholders until the school supplies real ones. UI pieces from [easyui](https://easyui.site); the click sparks use Click Spark from [React Bits](https://reactbits.dev).
