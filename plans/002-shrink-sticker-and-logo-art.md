# Plan 002: Sticker and logo art ships as small WebP files instead of 26 MB of PNG

> **Executor instructions**: Follow this plan step by step. Run every
> verification command and confirm the expected result before moving to the
> next step. If anything in the "STOP conditions" section occurs, stop and
> report. Do not improvise. When done, update the status row for this plan
> in `plans/README.md`, unless a reviewer dispatched you and told you they
> maintain the index.
>
> **Drift check (run first)**: `git diff --stat f6f0f9c..HEAD -- src/lib/facility-art.ts src/components/BrandHeader.tsx src/assets package.json`
> Any change: compare against "Current state" and STOP on a mismatch.

## Status

- **Priority**: P1
- **Effort**: S
- **Risk**: LOW
- **Depends on**: plans/001-*.md (only so commits stay ordered)
- **Category**: perf
- **Planned at**: commit `f6f0f9c`, 2026-11-21

## Why this matters

The homepage lags on load. Each of the four sticker PNGs is 1920x1920 and 5 to 6 MB, and the logo is 2.8 MB while displayed at 43px. They are served as raw `<img src>`, not through `next/image`, and the hero also uploads each one as a WebGL texture. Re-encoding once to WebP at display size removes about 25 MB from the first load. It also shrinks the textures the hero's WebGL stickers upload.

## Current state

File sizes, from `Get-ChildItem src/assets/processed`:

| File | Size |
|---|---|
| `court-club-basketball-sticker.png` | 5995 KB |
| `court-club-football-sticker.png` | 5696 KB |
| `court-club-pickleball-sticker.png` | 5062 KB |
| `court-club-volleyball-sticker.png` | 6087 KB |
| `court-club-logo.png` | 2843 KB |

`src/lib/facility-art.ts:1-13`:

```ts
import type { StaticImageData } from "next/image";
import basketballImg from "@/assets/processed/court-club-basketball-sticker.png";
import footballImg from "@/assets/processed/court-club-football-sticker.png";
import pickleballImg from "@/assets/processed/court-club-pickleball-sticker.png";
import volleyballImg from "@/assets/processed/court-club-volleyball-sticker.png";
...
export const facilityArt: Record<FacilityGroup, StaticImageData> = { basketball: basketballImg, volleyball: volleyballImg, pickleball: pickleballImg, football: footballImg };
```

`src/components/BrandHeader.tsx:7` is `import logoImg from "@/assets/processed/court-club-logo.png";`. It is rendered at line 42 as `<img className="brand-mark" src={logoImg.src} .../>`.

The `src/assets/*_original_*.png` files are the unprocessed sources. Leave them; they are not imported anywhere.

`vitest.config.ts` includes only `tests/unit/**/*.test.ts` and runs with `environment: 'node'`. Model the new test on `tests/unit/format.test.ts`.

## Commands you will need

| Purpose | Command | Expected on success |
|---|---|---|
| Add dependency | `npm i -D sharp` | exit 0 |
| Encode art | `npm run art` | prints 5 output paths, exit 0 |
| Unit test | `npx vitest run tests/unit/art-weight.test.ts` | `2 passed` |
| Typecheck | `npx tsc --noEmit` | exit 0 |
| Lint | `npm run lint` | exit 0 |

## Scope

**In scope**:
- `scripts/optimize-art.mjs` (create)
- `src/assets/web/` (create, with 5 `.webp` files)
- `src/lib/facility-art.ts` (import paths only)
- `src/components/BrandHeader.tsx` (import path only)
- `package.json` and `package-lock.json` (the `sharp` dev dependency and an `"art"` script)
- `tests/unit/art-weight.test.ts` (create)

**Out of scope**:
- Deleting anything under `src/assets/processed/` or `src/assets/*_original_*`. Keep the sources.
- Changing where or how stickers are rendered. Plans 005 to 008 do that.

## Git workflow

Current branch `feat/usp-reservations-overhaul`, conventional commits, no push.

## Steps

### Step 1: Write the failing test `tests/unit/art-weight.test.ts`

```ts
import { readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const dir = join(__dirname, '../../src/assets/web')

describe('web art', () => {
  it('has the four stickers and the logo', () => {
    expect(readdirSync(dir).sort()).toEqual([
      'basketball-sticker.webp', 'football-sticker.webp', 'logo.webp',
      'pickleball-sticker.webp', 'volleyball-sticker.webp',
    ])
  })
  it('keeps every file under 150 KB', () => {
    for (const f of readdirSync(dir)) expect(statSync(join(dir, f)).size).toBeLessThan(150 * 1024)
  })
})
```

**Verify**: `npx vitest run tests/unit/art-weight.test.ts` fails with `ENOENT` on `src/assets/web`.

### Step 2: Add sharp and the encode script

1. Run `npm i -D sharp`.
2. Add `"art": "node scripts/optimize-art.mjs"` to `package.json` scripts.
3. Write `scripts/optimize-art.mjs`:
   - Create `src/assets/web/`.
   - For each of `basketball`, `football`, `pickleball` and `volleyball`, write `src/assets/processed/court-club-<name>-sticker.png` out as `src/assets/web/<name>-sticker.webp`, resized to 720px wide with `fit: 'inside'` and the alpha kept.
   - Write `court-club-logo.png` out as `logo.webp`, 128px wide.
   - Use WebP quality 82 throughout. Print each output path and its size.

**Verify**: `npm run art` prints 5 lines. Then `npx vitest run tests/unit/art-weight.test.ts` gives `2 passed`. If a sticker is still over 150 KB, lower quality to 75 for stickers only, then STOP if it still fails.

### Step 3: Point the imports at the WebP files

In `src/lib/facility-art.ts`, change the four imports to `@/assets/web/<name>-sticker.webp`. In `BrandHeader.tsx`, import `@/assets/web/logo.webp`.

**Verify**: `npx tsc --noEmit` exits 0, `npm run lint` exits 0, and `npx playwright test tests/e2e/motion.spec.ts` passes. Playwright starts the dev server itself, and the spec checks that the four hero stickers render.

### Step 4: Commit

```bash
git add scripts/optimize-art.mjs src/assets/web src/lib/facility-art.ts src/components/BrandHeader.tsx package.json package-lock.json tests/unit/art-weight.test.ts
git commit -m "perf(art): re-encode stickers and logo as small webp"
```

## Test plan

`tests/unit/art-weight.test.ts`, with two tests: the file set, and the size cap.

## Done criteria

- [ ] `npx vitest run` passes, including the 2 new tests
- [ ] `grep -rn "assets/processed" src` returns no match
- [ ] `npx tsc --noEmit` and `npm run lint` exit 0

## STOP conditions

- `npm i -D sharp` fails to install a prebuilt binary on this Windows machine.
- Transparency is lost. Check by running `node -e "require('sharp')('src/assets/web/basketball-sticker.webp').metadata().then(m=>console.log(m.hasAlpha))"`; it must print `true`.

## Maintenance notes

New sticker art goes into `src/assets/processed/` as PNG, then `npm run art`. Never import a PNG from `processed/` directly.
