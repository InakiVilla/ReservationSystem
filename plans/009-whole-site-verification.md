# Plan 009: The redesign is verified across the site, and the README matches what shipped

> **Executor instructions**: Follow this plan step by step. Run every
> verification command and confirm the expected result before moving to the
> next step. If anything in the "STOP conditions" section occurs, stop and
> report. Do not improvise. When done, update the status row for this plan
> in `plans/README.md`, unless a reviewer dispatched you and told you they
> maintain the index.
>
> **Drift check (run first)**: confirm that rows 001–008 and 010–012 in `plans/README.md` are DONE. If any is not DONE, STOP.

## Status

- **Priority**: P2
- **Effort**: S
- **Risk**: LOW
- **Depends on**: plans/001 to 008 and 010 to 012 (run this plan last)
- **Category**: tests + docs
- **Planned at**: commit `f6f0f9c`, 2026-11-21

## Why this matters

Plans 001 to 008 and 010 to 012 each verify their own slice. This plan proves the whole branch holds together before the owner reviews it, and records the result in a form a reviewer can check without running anything.

## Current state

- Scripts in `package.json`:
  - `lint` (eslint)
  - `test` (`vitest run`)
  - `test:e2e` (`playwright test`)
  - `build` (`next build`)
- The e2e tests use `.env.local` and the seeded accounts (README "Seed accounts").
- `README.md` sections: Prerequisites, Local setup, Seed accounts, Restricting sign-up, Tests, Making someone an admin, Deploying, Open questions, Credits. There is **no** motion section. Line 10 says the project uses "GSAP for the motion".

## Commands you will need

| Purpose | Command | Expected |
|---|---|---|
| Lint | `npm run lint` | exit 0 |
| Types | `npx tsc --noEmit` | exit 0 |
| Unit | `npm test` | all passed |
| E2E | `npm run test:e2e` | all passed |
| Build | `npm run build` | exit 0 |
| Detector | `npx -y impeccable detect http://localhost:3000` | no line under the first URL heading except advisories; `hard-offset-shadow` advisories only on `.ink-button`, `.header-cta` and `.facility-card` |

## Scope

**In scope**:
- `README.md`: add a short "Design and motion" section
- `docs/verification-2026-11.md` and `docs/verification-2026-11/*.png` (create)
- `tests/e2e/screenshots.spec.ts` (create, skipped unless `SHOTS` is set)

**Out of scope**:
- Any source file. If a check fails, record which plan owns the failure and STOP. Do not fix it here.

## Steps

### Step 1: Full check

Run the six commands in the table, in order.

**Verify**: each gives its expected result. Copy each command's last 5 lines into `docs/verification-2026-11.md`.

### Step 2: Sticker containment

Run `grep -rln "facilityArt" src`.

**Verify**: the output is exactly `src/app/home-view.tsx` and `src/lib/facility-art.ts`. Stickers are hero-only.

### Step 3: Screenshots

Create `tests/e2e/screenshots.spec.ts`, gated by `test.skip(!process.env.SHOTS)` so normal runs skip it. It signs in with `login(page, USERS.student)` from `./helpers` and saves full-page screenshots of `/`, `/booking`, `/passes` and `/credits`, at 1440x900 and at 390x844, into `docs/verification-2026-11/<page>-<width>.png`. Run it with `$env:SHOTS='1'; npx playwright test tests/e2e/screenshots.spec.ts` (PowerShell) or `SHOTS=1 npx playwright test tests/e2e/screenshots.spec.ts` (Git Bash).

**Verify**: 8 PNG files exist. Reference them from `docs/verification-2026-11.md`.

### Step 4: README

Add a "Design and motion" section (under 15 lines). It covers:

- the palette tokens and fonts (one line each)
- that stickers appear only in the hero, with the peel-on intro after the headline
- that balls live in `#ball-dock` and are driven by `src/lib/ball-world.ts` and `BallLayer`
- that art is re-encoded with `npm run art`
- that the readability spec guards type sizes

**Verify**: `npx markdownlint-cli2 README.md` reports no errors, or skip this check if markdownlint is not installed and say so.

### Step 5: Commit

`docs: design and motion notes, verification record`

## Done criteria

- [ ] all six commands as expected
- [ ] Step 2 grep exact
- [ ] 8 screenshots plus `docs/verification-2026-11.md` committed

## STOP conditions

- Any command fails. Record it and name the plan whose scope owns the failing file.
- impeccable reports `hard-offset-shadow` as a counted anti-pattern on anything other than `.ink-button`, `.header-cta` or `.facility-card`.

## Maintenance notes

Re-run Step 1 and Step 2 before any future design PR.
