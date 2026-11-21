# Plan 010: The header's account menu and mobile menu use Base UI Menu and Vaul, not hand-built markup

> **Executor instructions**: Follow this plan step by step. Run every
> verification command and confirm the expected result before moving to the
> next step. If anything in the "STOP conditions" section occurs, stop and
> report. Do not improvise. When done, update the status row for this plan
> in `plans/README.md`, unless a reviewer dispatched you and told you they
> maintain the index.
>
> **Drift check (run first)**: `git diff --stat f6f0f9c..HEAD -- src/components/BrandHeader.tsx`
> Expected: only the logo import (Plan 002) and copy casing (Plan 004). Anything else: compare against "Current state" and STOP on a mismatch.

## Status

- **Priority**: P2
- **Effort**: S
- **Risk**: LOW
- **Depends on**: plans/002-*.md, plans/004-*.md (same file; tokens)
- **Category**: tech-debt (UI libraries)
- **Planned at**: commit `f6f0f9c`, 2026-11-21

## Why this matters

The owner's standing rule is to use established component libraries instead of hand-built components. The source is Emil Kowalski's curated `pick-ui-library` list: Base UI for menus and dialogs, Vaul for drawers. The header has two hand-built pieces:

- **The account dropdown** is a bare `<details>` element. It has no menu keyboard model (arrow keys, typeahead), does not close on outside click or Escape, and does not return focus to its button.
- **The mobile menu** is a `div` toggled by state, with a hand-written Escape listener. It cannot be dragged or flicked closed, does not trap focus, and lets the page scroll behind it.

The libraries fix all of this. `@base-ui/react` 1.7.0 is already installed.

## Current state

`src/components/BrandHeader.tsx`, at `f6f0f9c`:

- Lines 21–35: `const [open, setOpen] = useState(false)`, `menuButton` ref, and an `Escape` keydown effect.
- Lines 66–75, the account menu:

  ```tsx
  <details className="user-menu">
    <summary>{firstName}</summary>
    <div className="user-menu__panel">
      <Link href="/account">Account</Link>
      <form action={signOut}>
        <button type="submit">Sign out</button>
      </form>
    </div>
  </details>
  ```

- Lines 84–93: the `button.mobile-menu` toggle (`aria-expanded`, `aria-controls="mobile-sheet"`, Menu/X icons).
- Lines 96–125: `{open && (<nav id="mobile-sheet" className="mobile-sheet" ...>`, holding nav links, Admin (admin role only), Account plus a sign-out form or Sign in, and `.mobile-sheet__cta` "Reserve now".

Other facts:

- `Link` is `@/components/motion/TransitionLink`, a wrapper around `next/link` that renders an `<a>`.
- `signOut` is imported from `@/app/(auth)/actions`. Read its signature before Step 3.
- In `src/app/globals.css`:
  - `.user-menu`, `.user-menu summary`, `.user-menu__panel` and its links and buttons sit around lines 107–112.
  - `.mobile-sheet` rules sit in the `@media (max-width: 680px)` block around lines 133–142.
  - `.mobile-menu { display: none }` is set on desktop, and the `680px` media query shows it.

## Library facts (verified in `node_modules`)

- Base UI Menu is `import { Menu } from "@base-ui/react/menu"`. Its parts are `Root`, `Trigger` (renders `<button>`), `Portal`, `Positioner`, `Popup`, `Item`, `LinkItem` and `Separator`. Docs: `node_modules/@base-ui/react/docs/react/components/menu.md`. The "Navigate to another page" section covers `Menu.LinkItem`.
- Vaul is not installed. Install it with `npm i vaul` (1.1.2, peer `react ^19` OK). Import with `import { Drawer } from "vaul"`. Its parts are `Root`, `Trigger`, `Portal`, `Overlay`, `Content`, `Title`, `Handle` and `Close`. Read `node_modules/vaul/README.md` after installing.
- Base UI 1.7 also ships a `Drawer`. Do NOT use it; the curated list names Vaul for drawers.

## Commands you will need

| Purpose | Command | Expected |
|---|---|---|
| Install | `npm i vaul` | exit 0 |
| Header spec | `npx playwright test tests/e2e/header.spec.ts` | all passed |
| All e2e | `npm run test:e2e` | all passed |
| Readability spec | `npx playwright test tests/e2e/readability.spec.ts` | passed (from Plan 004) |
| Typecheck / lint | `npx tsc --noEmit`, `npm run lint` | exit 0 |

## Scope

**In scope**:
- `src/components/BrandHeader.tsx`
- `src/app/globals.css`: the `.user-menu*` and `.mobile-sheet*` rules, replaced by new rules
- `package.json` and `package-lock.json` (`vaul`)
- `tests/e2e/header.spec.ts` (create)

**Out of scope**:
- The desktop nav links and `TextRoll`.
- The `.header-cta` button.
- The admin link.
- `src/components/ui/*`.

## Git workflow

Current branch `feat/usp-reservations-overhaul`, conventional commits, no push.

## Steps

### Step 1: Write the failing header spec

Create `tests/e2e/header.spec.ts` with two `test.describe` blocks, each with its own `test.use`:

**Desktop (1440x900), signed in with `login(page, USERS.student)`:**

1. `getByRole('button', { name: 'Alex' })` exists. The seed student is `Alex Santos` (`supabase/seed.sql:32`), and the trigger shows the first name.
2. Press Enter on it, and `getByRole('menu')` is visible.
3. `ArrowDown` moves focus to `getByRole('menuitem', { name: 'Account' })`.
4. `Escape` closes the menu, and the trigger is focused again (`expect(trigger).toBeFocused()`).
5. Open the menu again, click outside (`page.mouse.click(5, 400)`), and the menu is hidden.

**Phone (390x844, `hasTouch: true`), signed out:**

1. Click `getByRole('button', { name: 'Open menu' })`, and `getByRole('dialog')` is visible and contains links `Find a court`, `My bookings`, `Sign in` and `Reserve now`.
2. Press `Escape`, the dialog is hidden, and the open button is focused.
3. Reopen, click the `Find a court` link, and the dialog is hidden.

**Verify**: `npx playwright test tests/e2e/header.spec.ts` fails on steps 2–5 (desktop) and 1–2 (phone; there is no `dialog` role today).

### Step 2: Account menu, Base UI

Replace the `<details>` block with:

```tsx
<Menu.Root>
  <Menu.Trigger className="user-menu__trigger">{firstName}</Menu.Trigger>
  <Menu.Portal>
    <Menu.Positioner sideOffset={8} align="end">
      <Menu.Popup className="user-menu__panel">
        <Menu.LinkItem render={<Link href="/account" />}>Account</Menu.LinkItem>
        <Menu.Item onClick={() => signOut()}>Sign out</Menu.Item>
      </Menu.Popup>
    </Menu.Positioner>
  </Menu.Portal>
</Menu.Root>
```

`signOut` is `export async function signOut()` with no arguments; it calls `redirect('/')` (`src/app/(auth)/actions.ts:44-48`), so calling it from a click handler is fine. Restyle with the Plan 004 tokens:

- `.user-menu__trigger`: same look as the old `summary`.
- `.user-menu__panel`: `background: var(--surface-card); border: 1px solid var(--hairline); border-radius: 12px; padding: 6px; box-shadow: 0 8px 24px rgba(17,24,39,.08)`.
- Items: `[data-highlighted] { background: var(--surface-raised) }`, 14px or larger.

Delete the old `.user-menu summary` rules.

**Verify**: the desktop header spec passes.

### Step 3: Mobile menu, Vaul

1. Run `npm i vaul`.
2. Delete the `open` state, the `menuButton` ref and the Escape effect.
3. Wrap the mobile button and the sheet in a Vaul drawer:

```tsx
<Drawer.Root direction="bottom">
  <Drawer.Trigger className="mobile-menu" aria-label="Open menu"><Menu size={20} /></Drawer.Trigger>
  <Drawer.Portal>
    <Drawer.Overlay className="mobile-sheet__overlay" />
    <Drawer.Content className="mobile-sheet" aria-describedby={undefined}>
      <Drawer.Handle className="mobile-sheet__handle" />
      <Drawer.Title className="sr-only">Menu</Drawer.Title>
      <nav aria-label="Mobile navigation"> ...same links as today... </nav>
    </Drawer.Content>
  </Drawer.Portal>
</Drawer.Root>
```

- Each link closes the drawer: wrap it in `<Drawer.Close asChild>`.
- The sign-out form keeps `action={signOut}`.
- Rename the lucide `Menu` icon import to `MenuIcon` so it does not clash with Base UI's `Menu`.

CSS:

- `.mobile-sheet`: `position: fixed; inset: auto 0 0 0; z-index: 60; background: var(--surface-card); border-top: 2px solid var(--ink); border-radius: 16px 16px 0 0; padding: 12px 16px calc(24px + env(safe-area-inset-bottom))`.
- `.mobile-sheet__overlay`: `position: fixed; inset: 0; z-index: 59; background: rgba(17,24,39,.4)`.
- `.mobile-sheet__handle`: Vaul's default handle, `margin: 0 auto 12px`.
- Keep `.mobile-menu` hidden above 680px.

**Verify**: both header spec blocks pass. Then run `grep -n "useState\|mobile-sheet\" \|onKey" src/components/BrandHeader.tsx`. The output has no `useState` and no `onKey`.

### Step 4: Full regression

**Verify**: `npm run test:e2e` passes, including the readability spec. `tsc` and `lint` exit 0.

### Step 5: Commit

`refactor(header): Base UI menu and Vaul drawer instead of hand-built menus`

## Done criteria

- [ ] header spec (both blocks) and all e2e pass
- [ ] `grep -n "<details\|keydown" src/components/BrandHeader.tsx` returns nothing
- [ ] `vaul` appears in `package.json` dependencies

## STOP conditions

- Clicking "Sign out" in the menu does not land on `/` signed out. The server-action redirect may not fire from a click handler; then wrap the item as `<form action={signOut}><Menu.Item render={<button type="submit" />} closeOnClick={false}>`. If that also fails, STOP.
- Vaul's drawer cannot be opened in Playwright's phone emulation. Report the error; do not fall back to Base UI Drawer without asking.
- The Base UI menu popup renders behind the sticky header (`z-index: 50`). Fix it with `.user-menu__panel { z-index: 60 }` once; if that does not work, STOP.

## Maintenance notes

- Add new header actions as `Menu.Item` or `Menu.LinkItem` in the account menu, and as links inside `Drawer.Close` in the mobile drawer.
- Do not reintroduce state-driven popovers. The rule is in the owner's library list: Base UI for primitives, Vaul for drawers.
