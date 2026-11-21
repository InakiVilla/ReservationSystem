# Plan 003: Real ball photos and a soccer field photo exist in the project and are credited

> **Executor instructions**: Follow this plan step by step. Run every
> verification command and confirm the expected result before moving to the
> next step. If anything in the "STOP conditions" section occurs, stop and
> report. Do not improvise. When done, update the status row for this plan
> in `plans/README.md`, unless a reviewer dispatched you and told you they
> maintain the index.
>
> **Drift check (run first)**: `git diff --stat f6f0f9c..HEAD -- src/lib/facility-art.ts src/app/credits/page.tsx public`

## Status

- **Priority**: P1
- **Effort**: M
- **Risk**: LOW
- **Depends on**: plans/002-*.md (it creates `tests/unit/art-weight.test.ts` and adds `sharp`)
- **Category**: direction
- **Planned at**: commit `f6f0f9c`, 2026-11-21

## Why this matters

The owner asked for real, high-quality ball photos to replace the sticker art in the physics "balls". The football card is also the only facility card without a photograph. The owner has approved downloading free-license images. This plan only sources, processes and credits the images. Plans 006 and 007 use them.

## Current state

`src/lib/facility-art.ts:22-27`:

```ts
/** Card hover photos from /public/photos (see /credits). Football has none. */
export const groupPhoto: Partial<Record<FacilityGroup, string>> = {
  basketball: "/photos/basketball-blue-court.jpg",
  volleyball: "/photos/volleyball-indoor.jpg",
  pickleball: "/photos/pickleball-shadows.jpg",
};
```

`src/app/credits/page.tsx:4-10` lists photos as Pexels-only records, and the link is built as `https://www.pexels.com/photo/${p.id}/`:

```ts
const photos = [
  { file: "basketball-blue-court.jpg", title: "...", by: "Reinis Brūzītis", id: 34688571 },
  ...
];
```

Existing photos in `public/photos/` are JPEGs of 145 to 1001 KB.

## Commands you will need

| Purpose | Command | Expected on success |
|---|---|---|
| Cut a ball | `node scripts/cut-balls.mjs <in> <out> <cx> <cy> <r>` | prints out path and size |
| Unit test | `npx vitest run tests/unit/art-weight.test.ts` | all pass |
| Typecheck | `npx tsc --noEmit` | exit 0 |

Plan 002 adds `sharp` as a dev dependency. If 002 is not done yet, run `npm i -D sharp` first.

## Suggested executor toolkit

- Use an image-search tool (for example `image_search`) to find candidates. Fetch only from `images.pexels.com`, `images.unsplash.com` or `upload.wikimedia.org`.
- Put each download in its own new folder under the system temp directory. Inspect it with an image viewer or Read tool before processing. Never run anything from that folder.

## Scope

**In scope**:
- `scripts/cut-balls.mjs` (create)
- `public/balls/basketball.webp`, `volleyball.webp`, `pickleball.webp`, `soccer.webp` (create)
- `public/photos/soccer-field.jpg` (create)
- `src/lib/facility-art.ts` (add `ballPhotos`, add `groupPhoto.football`, fix the comment)
- `src/app/credits/page.tsx` (generalize the record shape, add 5 rows)
- `tests/unit/art-weight.test.ts` (add a `describe`)

**Out of scope**:
- Any component that renders balls or cards (Plans 006 and 007).
- AI-generated images. Use photographs only.

## Steps

### Step 1: Add failing tests

Add `describe('ball and field photos')` to `tests/unit/art-weight.test.ts`:

- `public/balls` contains exactly `basketball.webp`, `pickleball.webp`, `soccer.webp` and `volleyball.webp`, each under 120 KB.
- `public/photos/soccer-field.jpg` exists and is under 300 KB.

Use the same `readdirSync` and `statSync` pattern as the existing `describe`, with `join(__dirname, '../../public/...')`.

**Verify**: the new tests fail with `ENOENT`.

### Step 2: Pick the five images

Selection rules:

- Each ball is photographed alone and in sharp focus. The ball's diameter is at least 800px in the source. It is close to head-on (round, not a strong ellipse) on a plain background. The pickleball is the yellow perforated kind. The soccer ball has classic panels.
- The soccer field photo is a grass pitch with visible lines, at least 1600px wide, and contains no people's faces in close-up.
- License: Pexels License, Unsplash License, or CC0 / CC BY on Wikimedia. Record the author, page URL and license for each image.

**Verify**: write the five records (file, title, author, page URL, license) into the credits change in Step 5. No image without all four fields.

### Step 3: Write `scripts/cut-balls.mjs` and cut the balls

- Arguments: `<input> <output> <cx> <cy> <r>`, all in source pixels.
- Crop the square `[cx-r, cy-r, 2r, 2r]`.
- Composite an SVG circle mask so the alpha is 0 outside radius `r`.
- Resize to 512x512 and write WebP at quality 85.

Measure each ball's centre and radius by opening the source and reading pixel coordinates.

**Verify**: all four files exist. Running `node -e "require('sharp')('public/balls/soccer.webp').metadata().then(m=>console.log(m.width,m.height,m.hasAlpha))"` prints `512 512 true`. View each WebP: the circle edge sits on the ball edge with no ring of background.

### Step 4: Resize the field photo

Use sharp: 1600px wide, JPEG quality 78, written to `public/photos/soccer-field.jpg`.

**Verify**: the Step 1 tests now pass.

### Step 5: Wire the data and credits

In `src/lib/facility-art.ts`:

- Add `football: "/photos/soccer-field.jpg"` to `groupPhoto`, change its type to `Record<FacilityGroup, string>`, and update the comment.
- Add:

  ```ts
  /** Real ball photos for the page-wide ball layer. `label` is spoken ("Toss the soccer ball"). */
  export const ballPhotos = [
    { group: "basketball", label: "basketball", src: "/balls/basketball.webp" },
    { group: "volleyball", label: "volleyball", src: "/balls/volleyball.webp" },
    { group: "pickleball", label: "pickleball", src: "/balls/pickleball.webp" },
    { group: "football", label: "soccer ball", src: "/balls/soccer.webp" },
  ] as const satisfies readonly { group: FacilityGroup; label: string; src: string }[];
  ```

In `src/app/credits/page.tsx`:

- Change each record to `{ file, title, by, href, source, license }` and move the five existing Pexels rows to it, with `href` set to the old URL and `license: "Pexels License"`.
- Render `source` and `license` in the `<p>`, and `href` as the link.
- Add the five new rows. Ball files live in `/balls/` and the field in `/photos/`, so store `file` as the full public path, for example `/balls/soccer.webp`, and update the existing rows to `/photos/...`.
- Update the intro paragraph so it no longer says photos are only from Pexels.

**Verify**: `npx tsc --noEmit` exits 0. `grep -c "license:" src/app/credits/page.tsx` gives `10`. Each of the five new author names appears in that file.

### Step 6: Commit

```bash
git add scripts/cut-balls.mjs public/balls public/photos/soccer-field.jpg src/lib/facility-art.ts src/app/credits/page.tsx tests/unit/art-weight.test.ts
git commit -m "feat(art): real ball photos and soccer field photo, credited"
```

## Done criteria

- [ ] `npx vitest run` passes
- [ ] `npx tsc --noEmit` exits 0
- [ ] `/credits` lists 10 photos, each with author, source link and license

## STOP conditions

- Writing into `public/balls` leaves any file other than the four WebPs (for example a `Thumbs.db`). Delete it; the test asserts the exact file set.
- No candidate meets the selection rules for one of the balls after three searches. Report the best candidates with URLs; do not lower the bar silently.
- A license is unclear, for example an image from a blog or a stock site with a watermark.

## Maintenance notes

`groupPhoto` is now total over `FacilityGroup`, so adding a facility type forces a photo. `ballPhotos` order is the order the balls drop in (Plan 007).
