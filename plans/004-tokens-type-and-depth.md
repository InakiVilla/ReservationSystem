# Plan 004: The public pages use one cool neutral palette, Figtree, readable sizes and one shadow style

> **Executor instructions**: Follow this plan step by step. Run every
> verification command and confirm the expected result before moving to the
> next step. If anything in the "STOP conditions" section occurs, stop and
> report. Do not improvise. When done, update the status row for this plan
> in `plans/README.md`, unless a reviewer dispatched you and told you they
> maintain the index.
>
> **Drift check (run first)**: `git diff --stat f6f0f9c..HEAD -- src/app/globals.css src/app/layout.tsx src/app/passes src/app/home-view.tsx src/app/booking/booking-flow.tsx`
> Changes from plans 001 to 003 are expected only in files those plans list. Anything else: STOP.

## Status

- **Priority**: P1
- **Effort**: L
- **Risk**: MED (one large CSS file; visual regressions possible)
- **Depends on**: plans/002-*.md
- **Category**: tech-debt (design system)
- **Planned at**: commit `f6f0f9c`, 2026-11-21

## Why this matters

Three audits flagged the design system itself:

- **impeccable** (`npx impeccable detect`) found:
  - white text on court blue `#5b7fe8` at 3.3–3.7:1, below the 4.5:1 minimum
  - Plus Jakarta Sans as an overused font (71% of all text)
  - the default cream background `#fffbf2`
- **unslop** found almost every label at 12px weight 700–800 in tracked uppercase, and a hard black offset shadow on nearly everything.

The owner says much of the text is too small to read. They chose to keep the court-poster identity (court blue, marigold, Fredoka display type, the black ink outline) and remove the noise around it.

## Current state

- `src/app/globals.css` is 52 KB. Most rules sit on a few very long lines; lines 54, 56, 58, 60, 62 and 64 are each several KB. Use your editor's search on selectors, not line numbers.
  - Line 36 is the `:root` block. It holds shadcn-style variables (`--background: #fffbf2; --foreground: #17171a; --card: #ffffff; --primary: #f5a93b; --muted-foreground: #66635e; --border: #d9d5ca; --ring: #5b7fe8; --radius: 0.9rem` and others). The shadcn components in `src/components/ui/` read these, so **keep every one of these names**.
  - Lines 12–15 are the `@theme inline` block: `--font-display: var(--font-fredoka)`, `--font-sans: var(--font-jakarta)` and `--font-mono: var(--font-mono-space)`.
  - Hard-coded colours appear everywhere: `#fffbf2` 17 times, `#5b7fe8`, `#33469e`, `#615d56`, `#625e57`, `#66635e` and `#17171a`.
  - About 81 declarations set 10–12px font sizes. `var(--font-jakarta)` appears 9 times.
- `src/app/layout.tsx:2,16-19` loads `Plus_Jakarta_Sans` as `--font-jakarta`. Fredoka is `--font-fredoka` and Space Mono is `--font-mono-space`.
- Tailwind utility classes in JSX also set small or uppercase text. Step 4 must change these too; editing the CSS alone does not fix them:
  - `font-jakarta` is used as a **class name** at `booking-flow.tsx:53,61,62,82,277` and `pass-view.tsx:104,113,133,134`. No CSS rule defines it, so it does nothing today. Delete the class; the body font applies.
  - `text-xs` (12px) appears in `booking-flow.tsx` (for example lines 62 and 361) and `pass-view.tsx` (for example lines 132, 134, 173 and 250).
  - `uppercase tracking-widest` appears at `pass-view.tsx:113`, `132` and `250`.
  - To list them all: `grep -n "text-xs\|uppercase\|tracking-wid\|font-jakarta" src/app/booking/booking-flow.tsx src/app/passes/pass-view.tsx`.
- `.eyebrow` is a 12px, uppercase, `.14em`-tracked label. Uppercase copy is written directly in JSX (for example `PLAY YOUR WAY`, `MY BOOKINGS`, `RESERVATION REQUEST`).
- Status labels are uppercase in code. `src/app/passes/pass-view.tsx:15-21`:

  ```ts
  const STATUS_LABEL: Record<ReservationStatus, string> = {
    pending: "PENDING REVIEW", approved: "CONFIRMED", rejected: "DECLINED", cancelled: "CANCELLED", completed: "CHECKED IN",
  };
  ```

  `pass-view.tsx:166` (`LOCATION` and similar `<small>` labels) and `:174` call `.toUpperCase()` on text.
- **Specs that assert uppercase text and must change with it** (Playwright's `toContainText` is case-sensitive):
  - `tests/e2e/booking.spec.ts:23-24`: `toContainText('PENDING')` and `toContainText('REVIEW')`
  - `tests/e2e/admin.spec.ts:34`: `toContainText('CONFIRMED')`
- **Test dependency, do not break:** `tests/e2e/helpers.ts:38` and `tests/e2e/admin.spec.ts:47` read the reservation code from `.request-success .eyebrow`. That element and class must keep existing.
- Contrast was checked for the new values. White on `#3b5bdb` is 5.67:1. `#2c47b8` on `#f5f7fa` is 7.25:1. `#5f6779` on `#f5f7fa` is 5.28:1. Ink `#17171a` on marigold is 9.05:1.

## Target tokens

Add these custom properties to `:root` and keep the shadcn names. Remap the shadcn names to these values: `--background: var(--surface-page)`, `--foreground: var(--text-1)`, `--muted-foreground: var(--text-3)`, `--border` and `--input: #d6dbe4`, `--ring: var(--court)`.

| Token | Value | Use |
|---|---|---|
| `--court` | `#3b5bdb` | hero ground, focus ring |
| `--court-ink` | `#2c47b8` | blue used as text or icons on light surfaces |
| `--marigold` | `#f5a93b` | primary action, selected state, hero headline letters |
| `--ink` | `#17171a` | outlines, the one hard shadow |
| `--surface-page` | `#f5f7fa` | page background (replaces `#fffbf2`) |
| `--surface-card` | `#ffffff` | cards, inputs |
| `--surface-raised` | `#eceff4` | chips, hover rows |
| `--text-1` | `#111827` | primary text |
| `--text-2` | `#4b5565` | secondary text |
| `--text-3` | `#5f6779` | meta, muted |
| `--hairline` | `rgba(17,24,39,.10)` | borders |
| `--shadow-ink` | `3px 3px 0 var(--ink)` | ONLY `.ink-button`, `.header-cta`, `.facility-card` |
| `--ease-out` | `cubic-bezier(0.22, 1, 0.36, 1)` | every transition |

Type scale, applied to every selector that sets a font size:

| Role | Size and weight |
|---|---|
| Body, `body` | 17px / 1.6, Figtree 400 |
| Reading text (paragraphs, card copy, list text) | 16px minimum |
| Labels, buttons, nav, chips | 14–15px, weight 500–600, sentence case, `letter-spacing: 0` |
| Mono meta (times, codes, prices) | 14px, Space Mono |
| Display (Fredoka) | weight 600, no change to sizes above 24px |

## Commands you will need

| Purpose | Command | Expected on success |
|---|---|---|
| Readability spec | `npx playwright test tests/e2e/readability.spec.ts` | all passed |
| All e2e | `npm run test:e2e` | all passed |
| Typecheck | `npx tsc --noEmit` | exit 0 |
| Lint | `npm run lint` | exit 0 |
| Slop detector | `npx -y impeccable detect http://localhost:3000` | see Step 5 |

The e2e tests use `.env.local`, which points at the project's Supabase instance, and the seed accounts (password `password123`, see README "Seed accounts"). Playwright starts or reuses `npm run dev` on port 3000.

## Scope

**In scope**:
- `src/app/globals.css`
- `src/app/layout.tsx` (font swap)
- Copy casing only (uppercase to sentence case), without changing structure, in:
  - `src/app/home-view.tsx`
  - `src/app/booking/booking-flow.tsx`
  - `src/app/passes/pass-view.tsx`
  - `src/app/(auth)/auth-form.tsx`
  - `src/components/BrandHeader.tsx`
- In `booking-flow.tsx` and `pass-view.tsx`, Tailwind classes that set text style: remove `font-jakarta`, and replace `text-xs`, `uppercase` and `tracking-wid*`. Also `STATUS_LABEL` and the `.toUpperCase()` calls in `pass-view.tsx`.
- `tests/e2e/readability.spec.ts` (create)
- These three assertion lines only, made case-insensitive (see Step 4): `tests/e2e/booking.spec.ts:23-24` and `tests/e2e/admin.spec.ts:34`

**Out of scope**:
- Admin pages (`src/app/admin/*`). They pick up the tokens automatically; their copy and type pass is deferred.
- Removing hero decoration, cards, stickers or balls (Plans 005 to 008). Bring those elements up to the type floor only, even if a later plan deletes them.
- `src/components/ui/*`.

## Git workflow

Current branch, conventional commits, one commit per step or two, no push.

## Steps

### Step 1: Write the failing readability spec

Create `tests/e2e/readability.spec.ts`. Use a desktop viewport of 1440x900. Sign in with `login(page, USERS.student)` from `./helpers` before visiting `/booking` and `/passes`. Visit `/`, `/login` (in a fresh context), `/booking` and `/passes`.

On each page, in `page.evaluate`, walk every element that is visible (`checkVisibility()`) and has a non-whitespace direct text node. Skip SVG text and `[aria-hidden="true"]` subtrees. Collect violations:

1. `fontSize < 14` (px).
2. A `P` element that is not monospace (computed `fontFamily` does not include `Space Mono`) with `fontSize < 16`.
3. `textTransform === 'uppercase'` or (text has 6 or more letters and `text === text.toUpperCase()`), unless the element is inside `h1`, is monospace, or matches `/^USP-\d/`.
4. `parseFloat(letterSpacing) / fontSize > 0.02` on text under 24px.

Assert the violation list equals `[]`, and print it on failure.

**Verify**: run it; it fails with dozens of violations.

### Step 2: Fonts

In `layout.tsx`, replace `Plus_Jakarta_Sans` with `Figtree` (`variable: "--font-ui"`, `subsets: ["latin"]`). In `globals.css`:

- set `@theme` `--font-sans: var(--font-ui), sans-serif`
- replace every `var(--font-jakarta)` with `var(--font-ui)`
- set Fredoka display rules to weight 600

Delete the no-op `font-jakarta` class from the JSX listed under "Current state".

**Verify**: `grep -rn "font-jakarta" src` returns nothing. `npx tsc --noEmit` exits 0.

### Step 3: Tokens and colours

Add the target tokens. Remap the shadcn names. Replace hard-coded colours by meaning:

- `#fffbf2` becomes `var(--surface-page)`, or `var(--surface-card)` where it is an input fill.
- `#5b7fe8` as a background becomes `var(--court)`.
- `#5b7fe8` or `#33469e` as text becomes `var(--court-ink)`.
- Greys `#615d56`, `#625e57`, `#66635e`, `#6a655c`, `#706a62` and `#777168` become `var(--text-2)` or `var(--text-3)`.
- `#17171a` text becomes `var(--text-1)`. Outlines and shadows become `var(--ink)`.

Delete the cream-specific `scrollbar-color` and set `scrollbar-color: var(--court) var(--surface-page)`.

**Verify**: `grep -c "#fffbf2\|#5b7fe8" src/app/globals.css` gives `0`.

### Step 4: Type floor, casing and depth

- Apply the type scale to every font-size declaration, so that nothing is under 14px.
- Remove `letter-spacing` above `.02em` on text under 24px.
- Remove `text-transform: uppercase` outside `h1`.
- Rewrite uppercase JSX copy in the in-scope files to sentence case, for example `PLAY YOUR WAY` becomes `Play your way` and `STEP 04 · READY FOR REVIEW` becomes `Ready for review`. Keep `.request-success .eyebrow` and its content (the reservation code).
- In JSX, replace `text-xs` with `text-sm` (14px) for meta, or `text-base` (16px) for text in a `<p>`. Remove `uppercase` and `tracking-widest`/`tracking-wider`.
- `STATUS_LABEL` becomes `"Pending review"`, `"Confirmed"`, `"Declined"`, `"Cancelled"` and `"Checked in"`. Remove the `.toUpperCase()` calls at `pass-view.tsx:166,174` and write the labels in sentence case (`Location`, ...).
- Update the three spec assertions to case-insensitive regexes, changing nothing else in those files:
  - `booking.spec.ts:23` `toContainText(/pending/i)`
  - `booking.spec.ts:24` `toContainText(/review/i)`
  - `admin.spec.ts:34` `toContainText(/confirmed/i)`
- Depth: keep `box-shadow: var(--shadow-ink)` only on `.ink-button`, `.header-cta` and `.facility-card`. Change status chips, step numbers, filters, date tags and slot statuses to flat chips: `border: 1px solid var(--hairline); border-radius: 6px; background: var(--surface-raised); box-shadow: none`.
- Make every `transition` use `var(--ease-out)` and name its properties. No `transition: all`.

**Verify**: `npx playwright test tests/e2e/readability.spec.ts` passes.

### Step 5: Regression and detector

**Verify**:
- `npm run test:e2e` passes (booking, admin and motion specs included).
- `npx -y impeccable detect http://localhost:3000` output contains no `low-contrast`, `overused-font` or `cream-palette` line. `kicker-above-heading` may remain until Plan 006. impeccable cannot sign in, so it only scans public pages; the readability spec covers the signed-in ones.

### Step 6: Commit

`style: cool neutral palette, Figtree, readable type floor, one shadow style`

## Done criteria

- [ ] readability spec, all e2e, `tsc` and `lint` pass
- [ ] `grep -rn "font-jakarta\|#fffbf2" src` returns nothing
- [ ] `grep -n "text-xs\|uppercase\|toUpperCase" src/app/booking/booking-flow.tsx src/app/passes/pass-view.tsx` returns nothing
- [ ] `grep -o "var(--shadow-ink)" src/app/globals.css | wc -l` is 3 or fewer (plus any `:hover`/`:active` variants of the same three selectors)

## STOP conditions

- A shadcn component in `src/components/ui/` visibly breaks (for example, toasts become unreadable) after the remap.
- An e2e spec fails for a reason other than the three case-sensitive assertions this plan updates (for example, a selector you changed). Report it; do not edit other spec lines.
- An e2e failure points at the cloud database (for example, seed accounts missing, or leftover reservations from an earlier run). Report it; do not modify data.
- You find you need to change markup structure, beyond copy casing, to pass the readability spec.

## Maintenance notes

New CSS must use the tokens, never hex. The readability spec is the guard; extend its page list when new public pages are added. The admin copy pass is deferred and listed in `plans/README.md`.
