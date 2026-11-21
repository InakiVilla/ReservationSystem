# USP Reservations

A sports facility reservation site for the school. Students and staff sign in, see which courts are open, and send a reservation request. Facility staff approve or reject requests, verify payments, close courts for maintenance, and check people in by scanning the QR code on their pass.

- Students: book up to 14 days ahead in two-hour blocks, see a pass with a real QR code, cancel before the start time.
- Staff get 20% off, board members and facility staff book free. Prices are worked out in the database, never in the browser.
- Two people can never hold the same court at the same time. Postgres enforces it with an exclusion constraint.
- Facility staff use `/admin`: the request queue, an all-courts calendar, a form to block a court, and an audit list.

Built with Next.js 16 (App Router), Supabase (Auth, Postgres, Row Level Security), Tailwind v4, and GSAP for the motion.

## Prerequisites

- Node 20 or newer
- [Docker Desktop](https://www.docker.com/products/docker-desktop/), running. The Supabase CLI starts the local database in containers.

## Local setup

```bash
npm ci
npx supabase start          # prints the API URL and keys
cp .env.example .env.local  # then paste the URL and the anon key from the line above
npm run db:reset            # applies supabase/migrations and supabase/seed.sql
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

## Seed accounts (local and development only)

All use the password `password123`.

| Email | Role |
|---|---|
| `student@usp.test` | student (Alex Santos) |
| `student2@usp.test` | student (Jamie Reyes) |
| `staff@usp.test` | staff, 20% off |
| `admin@usp.test` | admin |

Remove these accounts from any project that is reachable from the internet.

## Restricting sign-up to the school domain

The form check above can be bypassed by calling Supabase Auth directly, so the real rule lives in the database. Turn it on with one row (SQL editor, or `psql` locally):

```sql
insert into public.app_settings values ('allowed_email_domain', 'usp.edu.ph');
-- and to turn it off again:
delete from public.app_settings where key = 'allowed_email_domain';
```

Anyone whose email does not end in that domain is refused at sign-up, whichever way they try.

## Tests

```bash
npm test          # unit tests (Vitest): time, schedule, pricing, errors, grouping
npm run db:test   # database tests (pgTAP): RLS, double-booking, rules, decisions
npm run test:e2e  # browser tests (Playwright) against the running app
npm run lint && npx tsc --noEmit && npm run build
```

The e2e tests use the seed accounts and clean up after themselves by cancelling the bookings they make. They expect the dev server on port 3000, or start one.

## Making someone an admin

There is no admin sign-up. Promote a person once they have an account, in the Supabase SQL editor (or with `psql` locally):

```sql
update public.profiles set role = 'admin'
where id = (select id from auth.users where email = 'person@school.edu');
```

Roles are `student`, `staff`, `board`, `admin`. Only SQL can change a role.

## Deploying

1. Create a Supabase project. Then link and push the schema:
   ```bash
   npx supabase link --project-ref <your-project-ref>
   npx supabase db push
   ```
   Do not run `seed.sql` on production. It creates the test accounts above. Insert the facilities and hours from it by hand if the project is new.
2. Decide on email confirmation (Authentication, Providers, Email, "Confirm email"). For a presentation, turn it off so sign-up works with no mail setup. For real use, keep it on and configure SMTP. The sign-up form shows "Check your email to confirm your account" when it is on.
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

## Design and motion

- **Palette and type.** Court blue `--court`, marigold `--marigold` and ink `--ink` on a cool neutral page (`--surface-page`). Figtree for the interface, Fredoka for display headlines, Space Mono for times, codes and prices. New CSS uses the tokens in `src/app/globals.css`, never raw hex.
- **Stickers** appear only in the hero. The headline drops in one piece, then the page is ready (`hero:headline-done` window event).
- **Balls** rest in `#ball-dock` under "Good to know" and can be thrown anywhere on the page. The physics is `src/lib/ball-world.ts`; `BallLayer` only syncs it to the DOM. Reduced motion shows a static row.
- **Controls** use Base UI (menus, radio and checkbox groups, the cancel dialog), Vaul for the mobile drawer and NumberFlow for the live total.
- **Art** is re-encoded with `npm run art`; a unit test caps file sizes.
- **Readability** is guarded by `tests/e2e/readability.spec.ts` (14px floor, 16px paragraphs, no uppercase or tracked labels). Extend its page list when you add public pages.
- **Verification record:** `docs/verification-2026-11.md`.

## Credits

Photos are from Pexels and Unsplash. See `/credits` in the app for photographer names and links. The click sparks use Click Spark from [React Bits](https://reactbits.dev).
