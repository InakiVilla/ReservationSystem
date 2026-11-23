# Plan 019: A throwaway branch proves Astryx (Y2K theme, court-blue accent) installs and renders next to the existing Tailwind 4 app

> **Executor instructions**: Follow this plan step by step. Run every
> verification command and confirm the expected result before moving on. If
> anything in "STOP conditions" occurs, stop and report. Do not improvise.
> When done, update the status row for this plan in `plans/README.md`, unless
> a reviewer dispatched you and told you they maintain the index.
>
> **Drift check (run first)**: `git diff --stat 96214ea..HEAD -- package.json src/app/layout.tsx src/app/globals.css src/components/ui`
> If any of these changed, compare with "Current state" before proceeding; on
> a mismatch, STOP.

## Status

- **Priority**: P2
- **Effort**: S
- **Risk**: LOW (isolated branch; nothing merges)
- **Depends on**: plans/018-figma-v2-astryx-y2k.md approved by the owner. The owner's rule: no code for the redesign until the Figma frames are approved.
- **Category**: migration (spike)
- **Planned at**: commit `96214ea`, 2026-11-22

## Why this matters

On 2026-11-22 the owner chose to replace the current UI parts (shadcn `Button`, Base UI menus/radios/checkboxes/alert dialog, Vaul drawer, Sonner toasts) with **Astryx**, Meta's open-source React design system, themed from its `y2k` theme with the USP court-blue and marigold colors on top. Astryx is beta (0.7.x) and ships CSS in cascade layers (`@layer reset`, `@layer astryx-base`). This app's styles are Tailwind 4 plus a large hand-written `globals.css`, and unlayered CSS beats layered CSS regardless of specificity. Before rewriting nine screens, one small branch must prove the install, the layer order, the theme and the build all work. If they don't, the owner needs to know now, not halfway through a migration.

## Current state

- Stack (from `package.json`): `next` 16.3.1, `react`/`react-dom` 19.2.8, `tailwindcss` ^4, `lucide-react` (already installed; the Y2K theme's icon registry uses it). UI deps today: `@base-ui/react`, `vaul`, `sonner`, `@number-flow/react`, `shadcn`, `class-variance-authority`, `tw-animate-css`.
- Astryx facts (verified from npm on 2026-11-22): `@astryxdesign/core@0.7.17`, license MIT, peer deps `react >=19.0.0`, `react-dom >=19.0.0`, `@stylexjs/stylex ^0.19.0`; runtime dep `intl-messageformat`. Theme package `@astryxdesign/theme-y2k@0.7.17` exports `.` (theme source), `/built`, `/theme.css`, `/fonts.css`. Upstream has an example app `apps/example-nextjs-tailwind` in `github.com/meta/astryx`. Read it before Step 3.
- `src/app/globals.css` lines 1–9 today:
  ```css
  @import "tailwindcss";
  @import "tw-animate-css";
  @import "shadcn/tailwind.css";

  @custom-variant dark (&:is(.dark *));
  ```
  The file then defines `@theme inline` and `:root` tokens and many unlayered class rules (`.ink-button`, `.hero-poster`, and others).
- `src/app/layout.tsx` wraps the app in `SessionProvider` > `ErrorBoundary` > `SmoothScroll` > `PageTransition`, then `<Toaster />` from `@/components/ui/sonner`. It loads fonts with `next/font/google` (`Fredoka`, `Figtree`, `Space_Mono`) as CSS variables on `<html>`.
- This Next.js version has breaking changes from older docs. The repo's `AGENTS.md` says: read the relevant guide in `node_modules/next/dist/docs/` before writing code. Do that for anything touching `layout.tsx` or CSS imports.

## Commands you will need

| Purpose | Command | Expected on success |
|---|---|---|
| Install | `npm install` | exit 0 |
| Typecheck | `npx tsc --noEmit` | exit 0 |
| Lint | `npm run lint` | exit 0 errors (4 warnings exist today) |
| Unit tests | `npm test` | all pass |
| Build | `npm run build` | exit 0, route list printed |
| Dev server | `npm run dev` | serves on `http://localhost:3000` |
| Astryx CLI | `npx @astryxdesign/cli component Button` | prints Button import, usage and props |

## Suggested executor toolkit

- Read `node_modules/next/dist/docs/` for CSS and root layout guidance (repo rule).
- Run `npx @astryxdesign/cli docs styling` and `npx @astryxdesign/cli docs theme` after install; they are the authoritative docs for this version.
- Use the `superpowers:using-git-worktrees` skill if available for Step 1.

## Scope

**In scope** (only on branch `spike/astryx-y2k`, in a separate git worktree):
- `package.json`, `package-lock.json` (add Astryx deps)
- `src/app/globals.css` (layer order lines only, at the top)
- `src/app/layout.tsx` (wrap in `<Theme>`)
- `src/themes/usp.ts` (create: the USP theme)
- `src/app/astryx-spike/page.tsx` (create: a test page)

**Out of scope**:
- Every existing page and component (`home-view.tsx`, `booking-flow.tsx`, `pass-view.tsx`, `admin-desk.tsx`, `BrandHeader.tsx`, `src/components/ui/*`). The spike proves coexistence; it migrates nothing.
- Removing `@base-ui/react`, `vaul`, `sonner` or shadcn. That is the later migration plan.
- The user's working branch `feat/usp-reservations-overhaul`. It has uncommitted work; never touch it, never stash it.
- Supabase, server actions, data code.

## Git workflow

- Create a worktree: `git worktree add ../ReservationSite-astryx-spike -b spike/astryx-y2k 96214ea` and work only there.
- Commit message style matches the repo, e.g. `chore(spike): add astryx y2k theme` (conventional commits; see `git log --oneline -5`).
- Do NOT push, merge or open a PR.

## Steps

### Step 1: Worktree and baseline

Create the worktree (above), `cd` into it, run `npm install`, then `npm run build`.

**Verify**: build exits 0. Record the route list; Step 6 compares against it.

### Step 2: Install Astryx

`npm install @astryxdesign/core@0.7.17 @astryxdesign/theme-y2k@0.7.17 @stylexjs/stylex@^0.19.0` and `npm install -D @astryxdesign/cli@0.7.17`.

**Verify**: `npm ls @astryxdesign/core @stylexjs/stylex react` shows no `UNMET PEER` or `invalid`.

### Step 3: Layer order

Read upstream `apps/example-nextjs-tailwind` (its global CSS and layout). Then put an explicit layer order at the very top of `src/app/globals.css`, so Astryx base styles sit below Tailwind utilities and the existing unlayered rules keep working. Target shape (adjust only if the upstream example says otherwise):

```css
@layer reset, astryx-base, theme, base, components, utilities;
@import "@astryxdesign/core/reset.css" layer(reset);
@import "@astryxdesign/core/astryx.css";
@import "tailwindcss";
```

**Verify**: `npm run build` exits 0, and the existing home page at `/` still renders its header and facility cards (load it in the dev server and screenshot it; compare with `docs/verification-2026-11/home-1440.png`; layout must match).

### Step 4: USP theme

Create `src/themes/usp.ts` with `defineTheme({ extends: y2kTheme, ... })` (check the exact import names with `npx @astryxdesign/cli docs theme`). Override only:

- `--color-accent`: `["#3052d2", "#b8c3ff"]` (court tone 40 light / tone 80 dark).
- Selected/emphasis container: `#dde1ff` (court tone 90).
- A "yours" color for approved passes: `#ffb95b` (marigold tone 80) with ink `#2d241b` text.

Keep everything else from Y2K (periwinkle body `#cccffa`, ink `#2d241b`, square radius, Poppins).

**Verify**: `npx tsc --noEmit` exits 0.

### Step 5: Wrap and test page

In `src/app/layout.tsx`, wrap `children` in Astryx `<Theme theme={uspTheme}>` inside `SessionProvider`. Create `src/app/astryx-spike/page.tsx` rendering: a primary `Button`, a `SegmentedControl` with Basketball / Volleyball / Pickleball, a `SelectableCard` list of three blocks (one disabled, labelled "Held"), a `Badge`, a `BottomSheet` opened by a button, and a `Toast` trigger. Use `npx @astryxdesign/cli component <Name>` for each API; do not guess props.

**Verify**: `npm run build` exits 0. Dev server: `/astryx-spike` renders all six parts in Y2K styling with a court-blue primary button; keyboard Tab reaches every control; Escape closes the sheet. `/`, `/booking` and `/passes` still render as before (screenshots).

### Step 6: Report

Write `SPIKE-REPORT.md` in the worktree root (do not commit it to any shared branch) with: installed versions, the final layer order, whether Tailwind utilities or old `globals.css` rules collided with Astryx (with a screenshot), build size change from Step 1 (first-load JS of `/`), anything the CLI docs contradicted in this plan, and a go / no-go recommendation.

**Verify**: file exists and answers each item.

## Test plan

No new unit tests: this is a throwaway spike. `npm test` must still pass (it proves nothing in the data layer moved). The evidence is the build output, screenshots and `SPIKE-REPORT.md`.

## Done criteria

- [ ] Branch `spike/astryx-y2k` exists in worktree `../ReservationSite-astryx-spike`; `feat/usp-reservations-overhaul` is unchanged (`git -C <main repo> status` shows the same files as before).
- [ ] `npm run build`, `npx tsc --noEmit`, `npm test` exit 0 in the worktree.
- [ ] `/astryx-spike` renders the six parts; `/`, `/booking`, `/passes` look the same as their `docs/verification-2026-11/*.png` captures.
- [ ] `SPIKE-REPORT.md` written with a go / no-go.
- [ ] `plans/README.md` row for 019 updated.

## STOP conditions

- Plan 018 is not marked approved by the owner in `plans/README.md`.
- Peer-dependency conflict on install that `npm` cannot resolve without `--force` or `--legacy-peer-deps`.
- Importing Astryx CSS breaks the existing pages' layout and the layer order from the upstream example does not fix it in one try.
- Astryx needs a StyleX build plugin for the precompiled components (docs say no build plugin is needed for precompiled CSS; if that turns out false, STOP).
- Any step would require editing an out-of-scope file.

## Maintenance notes

- If the spike says go, the next plan migrates screen by screen in this order: tokens/theme → header (TopNav/MobileNav replace Base UI Menu + Vaul) → home → booking (SegmentedControl, SelectableCard, BottomSheet replace Base UI radio/checkbox) → passes (AlertDialog) → admin (SideNav, Table) → verify → remove `@base-ui/react`, `vaul`, `sonner`, shadcn `button.tsx`. `@number-flow/react` stays: Astryx has no animated number. That plan is written after the 018 frames are approved, against the frames' component names.
- Astryx is beta. Pin exact versions (no `^`) for `@astryxdesign/*` when migrating, and re-read `dist/theme.css` on every upgrade.
- E2E specs in `tests/e2e/` select elements by role and text in several places (e.g. `booking-controls.spec.ts`); the migration must keep accessible names stable or update those specs in the same plan.
