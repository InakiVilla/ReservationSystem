# Plan 018: The Figma file has a v2 sketch set in an Astryx Y2K + court-blue world, phone and desktop, with no AI-look tells

> **Executor instructions**: Follow this plan step by step. Run every
> verification and confirm the expected result before moving on. If anything
> in "STOP conditions" occurs, stop and report. Do not improvise. When done,
> update the status row for this plan in `plans/README.md`, unless a reviewer
> dispatched you and told you they maintain the index.
>
> **Drift check (run first)**: this plan edits a Figma file, not the repo.
> Run the read-only inventory in Step 0 and compare it with "Current state".
> If the page `Screens` no longer holds the frames listed there, STOP.

## Status

- **Priority**: P1
- **Effort**: L
- **Risk**: LOW (design file only; v1 frames are kept, not edited)
- **Depends on**: none
- **Category**: direction (design)
- **Planned at**: commit `96214ea`, 2026-11-22

## Why this matters

The owner reviewed the v1 Figma sketches and said they read as "AI slop". They are right by the taste skill's own list of tells: a cream page, one accent, soft shadows, rounded corners on every element, every card the same weight, and photos used one way only. The owner chose a new direction on 2026-11-22:

1. **Adopt Astryx** (Meta's open-source React design system, MIT, `@astryxdesign/core` 0.7.17, beta) **in code** later (plan 019).
2. **Start from the Astryx `y2k` theme**: playful pop, not the earlier "premium, calm".
3. **Use Material 3 Expressive methods** on top: tonal palettes from the brand seed colors, shape tension (sharp and round together), emphasized type for key moments, and spring motion.
4. **Desktop screens are required** (v1 had phone only).

This plan produces the sketches the owner reacts to before any code changes. The owner's standing rule: no implementation planning or code until the Figma frames are approved.

## Current state

**Figma file**: `https://www.figma.com/design/jpP6wLpNobOtgYZKULVxeh`, file key `jpP6wLpNobOtgYZKULVxeh`. One page, `Screens` (id `0:1`), holds:

| Node | Id | Notes |
|---|---|---|
| Assets frame | `1:54` | uploaded photos, named `photo/*`, `uspf/*`, `logo` |
| Components frame (v1) | `4:2` | v1 Button `4:18`, DayChip `4:31`, BlockRow `4:52`, StatusPill `4:65`, CourtCard `4:66`. Do not reuse in v2 |
| Home · signed in · 390 | `6:4` | v1 |
| Book · basketball · 390 | `7:58` | v1 |
| Book · confirm sheet · 390 | `9:100` | v1 |
| Pass · approved · 390 | `9:130` | v1, has a real QR vector named `QR` |
| Passes · wallet · 390 | `9:170` | v1 |

Local variable collection `USP tokens` (v1) and v1 text/effect styles exist. Leave them; v2 gets its own collection.

**Image hashes already in the file** (set as `{type:"IMAGE", imageHash, scaleMode:"FILL"}`):

| Name | Hash | Use |
|---|---|---|
| basketball court (stock) | `aa0c76e24753a7cfea9392e18cbcaa6ddc912161` | basketball |
| volleyball (stock) | `95c86bf88bd0150f5834a094e454368a0468fb43` | volleyball |
| pickleball (stock) | `2e06d1cd314ae85c9c5538dffd649fa8bbee39ad` | pickleball |
| pickleball at night (stock) | `a12d0e6d4d0bc69e33dc2b6d8af9e256882bfb18` | pickleball alt |
| soccer field (stock) | `9033491898deea5bed2593a98c3597f43bd9241e` | football alt |
| USPF night "I ♥ USP" sign | `3847e444e5b22837a21b8a7f08da43b9d345485a` | home hero (evening) |
| USPF new turf field + bus | `735d7d28a0c7235be7f74f0871ab92fa1834a658` | football; crop to the left half, the bus fills the right |
| USPF old field with goal | `37d3dafe3031428294835cbab07d3d49cef6e607` | football / campus |
| USPF gym (276px, small) | `b1b1771e107be5210a588f684167ede09f752455` | thumbnails ≤ 64px only |
| logo (PNG) | `2fb75624b54733a0e6de784aa73c2704f2bd95f1` | brand mark, `scaleMode:"FIT"` |

The USPF photos are the school's copyright: fine for sketches, not cleared for the live site.

**Product facts the screens must show** (from `PRODUCT.md`, verbatim terms): "reservation" for the booking, "pass" for the QR ticket, "block" for a two-hour slot, "court" for a bookable facility. Four facilities; pickleball is three separately bookable courts. Weekday blocks run 7:00–11:00 PM. Prices come from the database: Basketball ₱180/block, Volleyball ₱150/block, Pickleball free, Football schedule pending. Staff get 20% off; board and facility staff book free. A held block is shown as held, never hidden. Nothing under 14px; body 16px+.

**Decisions from the owner's grilling that still hold** (from `docs/superpowers/specs/2026-11-21-calm-redesign-design.md`): booking is one page with a live summary bar; confirm in a sheet with an optional payment reference field shown only when total > 0; pickleball shows Court 1·2·3 chips; the approved pass gets one "lands" reward moment; admin is a left nav with four views (Requests, Calendar, Blocks, Activity); Verify is phone-first with a huge valid/invalid state; Approved and Declined emails exist.

### Target world: Astryx `y2k` theme values (read from `@astryxdesign/theme-y2k@0.7.17`, `dist/theme.css`)

Light mode:

| Token | Value |
|---|---|
| `--color-background-body` | `#cccffa` (periwinkle page) |
| `--color-background-card` / `-surface` / `-popover` | `#ffffff` |
| `--color-background-muted` | `#f1e6db` |
| `--color-accent` / `--color-text-primary` / `--color-background-inverted` | `#2d241b` (warm ink) |
| `--color-text-secondary` | `#4f453b` |
| `--color-border` | `#382e24` (dark outline) |
| `--color-border-gray` | `#dfd5c9` |
| pastel backgrounds | blue `#addbff`, cyan `#b2f0ed`, green `#c5e17a`, orange `#ffc89d`, pink `#ffbfd9`, purple `#d5cdff`, red `#ffc3c3`, teal `#b6f2d7`, yellow `#ffe08a` |
| matching pastel borders | blue `#70c1ff`, green `#b5d360`, orange `#ffb477`, pink `#ffa8cd`, purple `#bbaaff`, yellow `#f9d059` |
| text error / success | `#880023` / `#3f4e00` |
| radius (container, element) | `0px` (square) |
| shadows | low `0 2px 4px #2d241b0D, 0 4px 8px #2d241b1A`; high `0 4px 6px #2d241b1A, 0 12px 24px #2d241b26` |
| fonts | Poppins (body and heading), JetBrains Mono (code only) |

### Brand layer: M3 tonal palettes (computed with `@material/material-color-utilities` 0.3.0)

Court blue seed `#3b5bdb`: 10 `#001355` · 20 `#002388` · 30 `#0736ba` · 40 `#3052d2` · 50 `#4d6cec` · 60 `#6d88ff` · 70 `#93a6ff` · 80 `#b8c3ff` · 90 `#dde1ff` · 95 `#f0efff`.
Marigold seed `#f5a93b`: 10 `#2a1800` · 20 `#462a00` · 30 `#643f00` · 40 `#845400` · 60 `#c78210` · 70 `#e69c2e` · 80 `#ffb95b` · 90 `#ffddb6` · 95 `#ffeedd`.

Note: Y2K's periwinkle page `#cccffa` sits between court tones 80 and 90, so the theme and the brand already agree.

**Role mapping** (use exactly):
- Primary action (Request, Send request, Check in): fill court-40 `#3052d2`, text `#ffffff` (contrast about 6:1).
- Selected state (day, block, court chip): court-90 `#dde1ff` fill + 2px court-40 border.
- "Yours" (your pass, approved, success moment): marigold-80 `#ffb95b` fill, ink `#2d241b` text. Marigold appears nowhere else.
- Everything else: Y2K ink, white cards, periwinkle page, pastels for status only (pending = purple `#d5cdff`, held = muted `#f1e6db`, open = green `#c5e17a`, declined = red `#ffc3c3`).

### Rules this design must obey (taste skill house rules + its AI-look tell list, applied to an app)

- No cream or beige page, no single soft shadow as the only depth, no same radius everywhere: Y2K is square (0px); use round **only** for tension in a few places (avatar, day-chip selection pill, the pass's perforation notches, one M3 shape crop per screen at most).
- Depth comes from the 1–2px ink outline and flat pastel blocks, not from blur shadows. Use `shadow-high` only on the bottom sheet and floating summary bar.
- No eyebrow labels, no pill badges above headings, no three equal icon cards, no gradient text, no emoji, no caption under any photo.
- One section per screen-height on desktop; equal left and right content edges.
- More real photos, used in different ways per screen (full-bleed, crop in an M3 shape, thumbnail strip, split), never the same "photo on top, text below" card everywhere.
- Plain copy. "Book a court", "Your passes", "Tonight · 7–11 PM". No slogans.
- Motion (annotate only, do not animate in Figma): M3 Expressive web curves. Fast spatial `cubic-bezier(0.42, 1.67, 0.21, 0.90)` 350ms for picks and the pass landing; fast effects `cubic-bezier(0.31, 0.94, 0.34, 1.00)` 150ms for color and opacity. Everything off under reduced motion.

## Commands you will need

There are no repo commands; the work runs through the Figma MCP tools.

| Purpose | Tool | Expected on success |
|---|---|---|
| Start session | `create_session` with `fileKey: "jpP6wLpNobOtgYZKULVxeh"` | returns a UUID; pass it as `sessionId` on every later call |
| Write/read canvas | `use_figma` (load the `figma:figma-use` and `figma:figma-generate-design` skills first; pass `skillNames: "figma-use,figma-generate-design"`) | returns the object your script `return`s |
| Visual check | `get_screenshot` with a frame id, `maxDimension: 1600` | PNG of that frame |
| Fonts | `await figma.listAvailableFontsAsync()` filtered to `Poppins` | styles include `Regular`, `Medium`, `SemiBold`, `Bold` |

## Suggested executor toolkit

- Skills: `figma:figma-use` and `figma:figma-generate-design` (mandatory before `use_figma`). `impeccable` (`critique` mode) for a self-review of screenshots.
- Optional reference: the official **Astryx Library (Community)** Figma file, `https://www.figma.com/community/file/1659998707120781098/astryx-library-community` (CC BY 4.0). Community files cannot be imported by the MCP; if the owner duplicates it to their drafts and gives you the file key, inspect its Button, Card, SegmentedControl, BottomSheet, Badge, SideNav and Table for proportions and match them. If not, build from the token table above.

## Scope

**In scope**: a new page `v2 · Astryx Y2K` in file `jpP6wLpNobOtgYZKULVxeh`, a new variable collection `USP v2 (Y2K)`, new text styles under `v2/`, new components under a `v2 Components` frame on that page, and the frames listed in Step 4.

**Out of scope**:
- The `Screens` page and every v1 node listed above: keep them for side-by-side comparison. Do not edit or delete.
- The repo. No file under `C:\Users\Ethan Leones\Documents\Projects\ReservationSite` changes, except this plan's status row in `plans/README.md`.
- Uploading new photos from the web. Use only the hashes listed. If a screen needs a photo not listed, use the closest listed one and note it in your report.

## Git workflow

Only `plans/README.md` changes in the repo. Do not commit; the owner commits.

## Steps

### Step 0: Inventory

Call `create_session`, then a read-only `use_figma`: `return figma.root.children.map(p=>({id:p.id,name:p.name}))` and, on page `0:1`, the top-level children's `id` and `name`.

**Verify**: the page `Screens` exists and its children include ids `1:54`, `4:2`, `6:4`, `7:58`, `9:100`, `9:130`, `9:170`. No page named `v2 · Astryx Y2K` exists yet (if it does, STOP: a previous run left work behind).

### Step 1: Tokens and styles

Create page `v2 · Astryx Y2K`. Create collection `USP v2 (Y2K)` with one mode `Light`. Add COLOR variables for every Y2K value and every court/marigold tone in "Current state", named `y2k/<role>` and `court/<tone>`, `marigold/<tone>`. Set scopes explicitly (fills: `FRAME_FILL`, `SHAPE_FILL`; text: `TEXT_FILL`; borders: `STROKE_COLOR`). Add FLOAT `radius/square = 0`, `radius/full = 999`, spacing `space/4,8,12,16,20,24,32,40,48,64,96`.

Text styles (Poppins; verify style names with `listAvailableFontsAsync` first): `v2/Display` 56/1.0 Bold −1.5px; `v2/Title L` 36/1.05 Bold −0.8px; `v2/Title M` 24/1.15 SemiBold; `v2/Title S` 18/1.3 SemiBold; `v2/Body` 16/1.55 Regular; `v2/Label` 15/1.3 Medium; `v2/Small` 14/1.35 Medium; `v2/Number` 32/1.0 Bold with tabular figures if available. Effect styles `v2/Shadow high` from the Y2K `shadow-high` value.

Every frame you create with `figma.createAutoLayout()` gets a white fill by default: set `fills = []` unless the frame is meant to be a surface (this caused white boxes in v1).

**Verify**: return the counts. Expected: ≥ 40 variables, 8 text styles, 1 effect style; every text style's `fontName.family === "Poppins"`.

### Step 2: Components (build once, place instances)

In a `v2 Components` frame on the new page, build these as components or component sets with variants. 1px or 2px ink `#382e24` outlines, 0px corners unless stated:

1. **Button**: `kind=primary` (court-40 fill, white text), `kind=yours` (marigold-80, ink text), `kind=outline` (white, 2px ink border), `kind=quiet` (no fill, ink text, underline). TEXT property `Label`, BOOLEAN `Icon`. Height 48 (desktop) / 52 (phone primary).
2. **CourtTile**: photo + name + price + open-blocks status. Variants `layout=wide` (photo left 40%, text right; desktop) and `layout=tall` (photo top; phone). Square corners, 2px ink border. On hover state (variant `state=hover`): 4px offset ink shadow `4px 4px 0 #2d241b`. That hard offset is the Y2K signature; use it only for hover and pressed-state notes, never at rest.
3. **DayChip**: `state=default|selected|full`. Square tile; selected = court-90 fill, 2px court-40 border, and a round dot under the date (the one round element).
4. **BlockRow**: `state=open|selected|held`. Held = `#f1e6db` fill, text "Held", no hiding.
5. **StatusTag**: square pastel tag with a 1px matching pastel border: approved (marigold-80), pending (purple), open (green), held (muted), declined (red), checked in (teal). TEXT property `Text`. Set each variant's own default text: v1 broke because a set shares one TEXT default.
6. **SummaryBar**: day · n blocks · total (`v2/Number`) + primary Button.
7. **Pass**: the boarding pass. Photo strip, title, StatusTag, Date/Time/Where grid, perforation with two round notches, QR. Copy the `QR` vector from frame `9:130` with `.clone()`.
8. **NavItem**: for TopNav (desktop), bottom tabs (phone) and SideNav (admin).

**Verify**: return every component id and variant count. Expected: Button 4 variants, CourtTile 4 (2 layouts × 2 states), DayChip 3, BlockRow 3, StatusTag 6. Take ONE screenshot of `v2 Components`: no text clipped, no white boxes, no rounded corners except the listed exceptions.

### Step 3: Layout grids

Phone frames 390 wide, 16px side margins. Desktop frames 1440 wide, 12-column grid, 80px side margins, 24px gutters, content max 1280. A desktop top bar 72px tall: logo, Book, Passes, account. Phone: bottom tab bar (Home, Book, Passes).

**Verify**: each new frame's `width` is 390 or 1440.

### Step 4: Frames

Build each screen from Step 2 instances. Desktop composition must differ from phone, not be a stretched phone. Names and contents:

| Frame | Size | Contents |
|---|---|---|
| `v2 Home · signed in · 390` | 390 | greeting + date; "Your next game" Pass mini (marigold edge); court list using `CourtTile tall`, each photo cropped differently (one in an M3 shape such as the "cookie" or "pill" crop, others square) |
| `v2 Home · signed in · 1440` | 1440 | split hero: left 7 columns night-sign photo full height of the first screen with "Tonight · 7–11 PM" set large in `v2/Display`; right 5 columns "Your next game" pass + "Book a court" CTA. Second screen: courts as `CourtTile wide` in a 2 × 2 grid |
| `v2 Home · signed out · 1440` | 1440 | same as above without the pass; right column shows sign-in |
| `v2 Book · basketball · 390` | 390 | photo header, court switcher (segmented, square), DayChip strip, BlockRow list (one held, one selected), SummaryBar fixed at bottom |
| `v2 Book · pickleball · 390` | 390 | as above with Court 1·2·3 chips under the switcher |
| `v2 Book · 1440` | 1440 | left 5 columns: tall court photo + court facts; right 7 columns: switcher, day strip, block list; SummaryBar docked at the bottom of the right column |
| `v2 Confirm sheet · 390` | 390 | Book screen behind a 45% ink scrim; bottom sheet with summary, price rows (1 block × ₱180, Student rate, Total), payment reference field + hint, "Send request" |
| `v2 Confirm dialog · 1440` | 1440 | same content as a centered dialog over the Book page |
| `v2 Pass · approved · 390` | 390 | full Pass component; annotation "lands once: scale .96→1, fast spatial spring" |
| `v2 Passes · wallet · 390` and `· 1440` | both | upcoming as Pass minis (approved in marigold, pending in purple), past as a dense list, "Show cancelled (10)" link |
| `v2 Verify · valid · 390` and `v2 Verify · invalid · 390` | 390 | phone-first: a huge full-width state block (valid = green `#c5e17a`, invalid = red `#ffc3c3`), name, court, time, one big "Check in" |
| `v2 Admin · Requests · 1440` | 1440 | left SideNav (Requests with pending count, Calendar, Blocks, Activity); a dense table: code, person, court, date, blocks, total, payment ref, Approve/Decline; one row in "Queue clear" empty state variant beside it |
| `v2 Admin · Calendar · 1440` | 1440 | courts × blocks grid for one day, held/approved/blocked cells |
| `v2 Email · approved` and `v2 Email · declined` | 600 wide | logo, one line, pass summary block, one button; declined shows the staff note and "Book again" |

**Verify** after each 3–4 frames: one `get_screenshot` per new frame batch. Check: no clipped text, no white default fills, no placeholder text ("Request", "Title"), prices and terms match "Current state".

### Step 5: Self-critique against the tells

Screenshot every v2 frame. For each, list any of these and fix them: cream/beige surface; a soft shadow at rest on a card; a rounded corner outside the allowed exceptions; two sections built around the same photo; an eyebrow label; a caption under a photo; marigold used for something that is not "yours"; any text under 14px.

**Verify**: your report lists every frame with "0 tells" or the fixes made.

## Test plan

No code tests. The evidence is: Step 1 counts, Step 2 component ids and variant counts, one screenshot per frame batch, and the Step 5 tell list.

## Done criteria

- [ ] Page `v2 · Astryx Y2K` exists with ≥ 17 frames named as in Step 4.
- [ ] Every frame's width is 390, 600 or 1440.
- [ ] All text uses Poppins (read back `fontName.family` for every TEXT node on the page; the only allowed exception is none).
- [ ] No node on the page has `cornerRadius > 0` except avatars, the selected-day dot, perforation notches and at most one shape crop per frame.
- [ ] v1 nodes `1:54`, `4:2`, `6:4`, `7:58`, `9:100`, `9:130`, `9:170` are unchanged.
- [ ] `plans/README.md` row for 018 updated.

## STOP conditions

- Step 0 inventory does not match "Current state".
- Poppins is not available in `listAvailableFontsAsync()`.
- A `use_figma` call fails twice with the same error after one fix.
- The owner's seat cannot edit the file (the plan is `team::1600757702401829135`, a starter team where the owner has a "View" seat; the file is in their drafts, which worked for v1). If writes are refused, STOP.
- You find yourself wanting to round corners or add soft shadows to make it "look nicer": that is the slop this plan removes. Stop and ask instead.

## Maintenance notes

- Plan 019 (adopt Astryx in code) builds from these frames. Keep component and frame names stable; 019 references them.
- The Y2K values come from `@astryxdesign/theme-y2k@0.7.17`. Astryx is beta; if 019 installs a newer version, re-read its `dist/theme.css` and update the `USP v2 (Y2K)` collection.
- Court photos are still stock. When the owner supplies real USPF court and gym photos, swap the hashes; the layouts do not change.
