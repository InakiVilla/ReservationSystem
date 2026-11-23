# Plan 024: Pro Shop Wall UI fixes (hero title, Astryx buttons and forms, footer, old CSS)

## Status

- **Priority:** P1
- **Branch:** `feat/pro-shop-wall-ui` in the worktree `../ReservationSite-newui`
- **Planned at:** 2026-11-22, on uncommitted work on top of `d295600`
- **Reported by:** the user, after reviewing http://localhost:3001

## Findings

| # | Finding | Impact | Effort | Evidence |
|---|---|---|---|---|
| 1 | The hero title lost its gold fill. The color reset in `shop.css` uses `:is(.home-page, .shop-page) :where(h1, …)`, and `:is()` carries class weight. That weight beats `.hero-court__title { color }` in `globals.css`, so the title fill turns white and only the gold stroke is left. | High | S | `src/app/shop.css` (the reset line); `src/app/globals.css` (the `.hero-court__title` rule) |
| 2 | The buttons are hand-rolled and carry drop shadows: `.btn`, `.hero-cta`, `.panel__bar` and `.send`. They do not use the Astryx `Button`, and the user rejects shadows on buttons. | High | M | `src/app/shop.css` |
| 3 | The sign-in, sign-up and account forms are raw `<input>` elements restyled with CSS overrides, not the Astryx `TextInput`. | High | S | `src/app/(auth)/auth-form.tsx`, `.form-page .auth-field input` |
| 4 | The footer is a band of plain text with no job. | Medium | S | `src/components/shop/SiteFooter.tsx` |
| 5 | The old 53 KB Court Club `globals.css` still loads underneath the new world. New pages need resets to hide its rules. | Medium | L | `src/app/globals.css` |

## Steps

1. **Hero title.** Change the reset to `:where(.home-page, .shop-page) :where(…)` so it has zero specificity.
   - **Verify:** the computed `color` of `#hero-heading` is `rgb(248, 194, 32)`.
2. **Buttons.** Replace every `.btn` usage with the Astryx `Button` from `@astryxdesign/core/Button`.
   - Use `variant="primary"`, `size="lg"`, and `href` plus `as={Link}` for links.
   - Delete the `.btn` rules.
   - Remove `box-shadow` from `.hero-cta` and `.panel__bar`.
   - **Verify:** `grep -n "box-shadow" src/app/shop.css` shows no button selectors.
3. **Forms.** Rebuild `auth-form.tsx` with Astryx `TextInput`, using `htmlName` and `autoComplete` so the server action still receives `email`, `password` and `fullName`, and an Astryx `Button` with `type="submit"`.
   - Delete the `.form-page .auth-field` CSS.
   - **Verify:** `npx playwright test header booking` passes. The login helper fills `input[name=email]`.
4. **Footer.** Make the footer the wall in small: four court-colored links, each to its booking page, with a short brand line under them.
5. **Old CSS (not done in this pass).** Delete the `globals.css` rules for classes that no longer exist in `src/`.
   - Find them with `grep -o "^\.[a-z-]*" src/app/globals.css | sort -u`, then grep each class in `src/`.
   - **STOP** if the admin desk still uses a rule.

## Done criteria

- `npx tsc --noEmit` exits 0.
- `npm run lint` reports 0 errors.
- `npm test` passes.
- `npx playwright test` passes, apart from skips for time of day.
- In screenshots of `/`, `/login` and `/booking` at 1440 and 390 wide, no button has a shadow and the title is solid gold.
