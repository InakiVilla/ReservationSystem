# Plan 006: The facilities section shows four photo-led cards, without photo rain, sticker heading or card fan

> **Executor instructions**: Follow this plan step by step. Run every
> verification command and confirm the expected result before moving to the
> next step. If anything in the "STOP conditions" section occurs, stop and
> report. Do not improvise. When done, update the status row for this plan
> in `plans/README.md`, unless a reviewer dispatched you and told you they
> maintain the index.
>
> **Drift check (run first)**: `git diff --stat f6f0f9c..HEAD -- src/components/motion/GravityTrail.tsx src/components/motion/StickerHeading.tsx src/components/motion/FacilityFan.tsx`
> Expected: no changes. `home-view.tsx`, `facility-art.ts` and `globals.css` were changed by Plans 002–005; that is expected.

## Status

- **Priority**: P1
- **Effort**: M
- **Risk**: LOW
- **Depends on**: plans/003-*.md (`groupPhoto.football`), plans/004-*.md
- **Category**: direction + perf
- **Planned at**: commit `f6f0f9c`, 2026-11-21

## Why this matters

The owner's notes on this section:

- The photo rain is "annoying and laggy".
- The soccer card has no background image.
- Stickers are reused too much.
- The cards "feel like AI slop".

The taste audit bans tilted cards and cards that fade in on scroll. Today each card shows a sticker on a flat tint, a photo appears only on hover, cards sit tilted, and they bounce in with an elastic animation. After this plan, every card leads with a real photograph and stays still apart from a small hover lift.

## Current state

`src/app/home-view.tsx`, facilities section (line 44 onward):

```tsx
<section id="facilities" className="facilities-section"><GravityTrail images={trailPhotos}>
  <motion.div className="section-intro section-intro--split" initial={{ opacity: 0, y: 28 }} whileInView={{ opacity: 1, y: 0 }} ...>
    <div><p className="eyebrow"><Zap .../> Play your way</p><h2>Choose your<br /><span><StickerHeading stickers={[...]}>home court.</StickerHeading></span></h2></div>
    <div className="section-intro__aside"><p>Every booking follows campus operating hours. Weekday courts open from <strong>7:00 PM to 11:00 PM</strong>; weekend times depend on the facility.</p><figure className="intro-photo"><Image src="/photos/pickleball-night.jpg" .../></figure></div>
  </motion.div>
  <FacilityFan>
    {cards.map((card, index) => (
      <article key={card.group} className={`facility-card facility-card--${index + 1}`}>
        <div className="facility-card__media">{groupPhoto[card.group] && <Image className="facility-card__photo" .../>}<img className="facility-card__art" src={facilityArt[card.group].src} alt="" /><span className={card.bookable ? "status-sticker" : "status-sticker status-sticker--muted"}>{card.bookable ? openLabel(card.openToday) : "Ask facility staff"}</span></div>
        <div className="facility-card__body">... <div className="facility-card__footer"><strong>{card.rateLabel}</strong>{card.href ? <Link className="circle-arrow" href={card.href} aria-label={`Reserve ${card.name}`}>...</Link> : <span className="facility-note">Ask facility staff</span>}</div></div>
      </article>
    ))}
  </FacilityFan>
</GravityTrail></section>
```

Plan 004 may already have changed the eyebrow copy casing.

- `CardSummary` and `openLabel` come from `src/lib/facility-summary.ts`. Read them before you start. `card.href` is null for the football card, which is not bookable.
- `globals.css` card rules:
  - search for `.facility-grid`, `.facility-card`, `.facility-card--2` to `--4` (tilt and offset transforms), `.facility-card__media`, `.facility-card__art`, `.facility-card__photo`, `.status-sticker`, `.circle-arrow`, `.section-intro`, `.intro-photo`, `.sticker-heading*`, `.gravity-trail*`
  - the `@media (max-width: 980px)` and `680px` overrides
- `src/lib/facility-art.ts` exports `trailPhotos`. After this plan it has no users.
- `next/image` renders `src` as `/_next/image?url=%2Fphotos%2F...`. In tests, decode it with `decodeURIComponent` before matching.

## Commands you will need

| Purpose | Command | Expected |
|---|---|---|
| Cards spec | `npx playwright test tests/e2e/cards.spec.ts` | all passed |
| All e2e | `npm run test:e2e` | all passed |
| Typecheck / lint | `npx tsc --noEmit`, `npm run lint` | exit 0 |

## Scope

**In scope**:
- `src/app/home-view.tsx`: the facilities `<section>` and its imports
- `src/app/globals.css`: the selectors listed above
- `src/lib/facility-art.ts`: delete `trailPhotos`
- Delete `src/components/motion/GravityTrail.tsx`, `StickerHeading.tsx` and `FacilityFan.tsx`
- `tests/e2e/cards.spec.ts` (create)

**Out of scope**:
- The hero (Plan 005), and the rules strip and footer (Plan 007)
- `src/app/credits/page.tsx`. Keep crediting `pickleball-night.jpg`; the file stays in `public/`.

## Steps

### Step 1: Write the failing cards spec

Create `tests/e2e/cards.spec.ts` with a 1440x900 viewport. Then go to `/` and scroll `#facilities` into view.

- `.facility-card` has count `4`.
- Each card has exactly one `img`. `decodeURIComponent(src)` contains `/photos/`, and the image is visible.
- No `img` inside `#facilities` has a decoded `src` containing `sticker`.
- `.gravity-trail, .sticker-heading, .intro-photo` has count `0`.
- Each card's computed `transform` is `none` while the mouse is away (`page.mouse.move(0, 0)` first).
- The football card, found by `hasText: 'Football'`, contains no `a[href^="/booking"]`, and `getByText('Ask facility staff')` inside it has count `1`.
- Every other card has exactly one `a[href^="/booking"]` with visible text `Reserve`.
- The heading `Choose your home court` is visible, with no trailing period.

**Verify**: the spec fails.

### Step 2: Rebuild the intro

Replace the `motion.div` intro with a plain `<div className="section-intro section-intro--split">` with no entrance animation. Remove:

- the eyebrow paragraph (impeccable `kicker-above-heading`)
- `StickerHeading`
- the `intro-photo` figure

The `h2` becomes `Choose your<br /><span>home court</span>`. Keep the opening-hours paragraph as is.

**Verify**: `npx tsc --noEmit` exits 0.

### Step 3: Rebuild the card

Markup per card, keeping the `article.facility-card` root without index classes:

1. `div.facility-card__media` (aspect-ratio 4/3) holds `<Image className="facility-card__photo" src={groupPhoto[card.group]} alt="" fill sizes="(max-width: 680px) 100vw, (max-width: 1180px) 50vw, 25vw" />`, always visible.
2. The status chip goes inside `.facility-card__media` at the lower left. It shows `openLabel(card.openToday)` when bookable; otherwise "Schedule pending".
3. `.facility-card__body` holds, in order:
   - the type line as a `<span className="facility-card__type">` (`groupDetail[card.group].type`, 14px, `--text-2`). Use a `span`, not a `p`: Plan 004's readability spec requires every non-mono `<p>` to be at least 16px
   - `h3` with the name (Fredoka 28px)
   - one 16px detail line
   - the location with `<MapPin size={16} strokeWidth={1.5} />`
   - a footer with `card.rateLabel` in Space Mono 14px and either `<Link className="ink-button ink-button--small" href={card.href}>Reserve</Link>` or `<span className="facility-note">Ask facility staff</span>`

Delete `facility-card__art` and the `circle-arrow` link.

CSS:

- Delete the `.facility-card--N` and `.facility-card__art` rules and every tilt or offset transform.
- Grid: 4 columns at 1180px and up, 2 at 681–1179px, 1 at 680px and below, with a `20px` gap.
- Card radius 16px, `border: 2px solid var(--ink)`, `box-shadow: var(--shadow-ink)`.
- Hover and focus-within: `transform: translateY(-2px)`, and the photo `transform: scale(1.03)`. Use `transition: transform 160ms var(--ease-out)` on both.
- Add `.ink-button--small` with `min-height: 36px; padding: 8px 14px; font-size: 14px`.

**Verify**: the cards spec passes.

### Step 4: Delete dead code

Delete the three components and their CSS (`.gravity-trail*`, `.sticker-heading*`, `.facility-grid.is-gsap`, `.intro-photo`, `.section-intro__aside > p`). Delete `trailPhotos`. Remove the now-unused imports (`motion` only if no longer used, `Zap`, `Image` only if unused).

**Verify**: running `grep -rn "GravityTrail\|StickerHeading\|FacilityFan\|trailPhotos" src` returns nothing. `npm run lint` and `npx tsc --noEmit` exit 0. `npm run test:e2e` passes.

### Step 5: Commit

`feat(home): photo-led facility cards; remove photo rain, sticker heading and card fan`

## Done criteria

- [ ] cards spec and all e2e pass, including `tests/e2e/readability.spec.ts`
- [ ] the grep in Step 4 returns nothing
- [ ] `npx -y impeccable detect http://localhost:3000` has no `kicker-above-heading` line
- [ ] only in-scope files changed (`git status`)

## STOP conditions

- `groupPhoto.football` does not exist (Plan 003 not done).
- The football card's `card.href` is non-null. `supabase/seed.sql:8` seeds football as `'unavailable'`, so `href` should be null; if it is not, someone changed the live data. Report it; do not change the assertion.
- The cards spec fails at Step 1 for a reason other than the missing new markup (for example, fewer than 4 cards because the database is not seeded).

## Maintenance notes

Cards no longer depend on `facilityArt`, which is now hero-only. A new facility type needs an entry in `groupPhoto`; TypeScript enforces it after Plan 003.
