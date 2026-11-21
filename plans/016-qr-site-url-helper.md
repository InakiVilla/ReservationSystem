# Plan 016: Build the QR site URL in one tested helper

> **Executor instructions**: Follow this plan step by step. Run every
> verification command and confirm the expected result before moving to the
> next step. If anything in the "STOP conditions" section occurs, stop and
> report — do not improvise. When done, update the status row for this plan
> in `plans/README.md` — unless a reviewer dispatched you and told you they
> maintain the index.
>
> **Drift check (run first)**: `grep -n "x-forwarded-proto" src/app/passes/page.tsx`
> must show one line. If it shows nothing, the audit fixes are missing: STOP.

## Status

- **Priority**: P3
- **Effort**: S
- **Risk**: LOW
- **Depends on**: none
- **Category**: bug
- **Planned at**: commit `d5707dd` plus the uncommitted audit fixes, 2026-11-21

## Why this matters

Each approved booking gets a QR code that opens `<site>/verify/<token>`. If `NEXT_PUBLIC_SITE_URL` is not set, `src/app/passes/page.tsx` builds the site address from request headers. That code has three gaps: a missing `host` header gives `http://null`, a comma-separated `x-forwarded-proto` (`https,http`, which some proxies send) gives an invalid address, and a trailing slash in the environment variable gives `//verify/...`. The QR then scans to a broken page at the desk. After this plan one small function handles all of this and has tests.

## Current state

`src/app/passes/page.tsx` lines 1-14 (imports and the code to replace):

```tsx
import { headers } from "next/headers";
import QRCode from "qrcode";
import { requireUser } from "@/lib/auth/dal";
import { listMyReservations, splitUpcoming } from "@/lib/data/reservations";
import PassView from "./pass-view";

export default async function Passes() {
  const user = await requireUser("/passes");
  const { upcoming, history } = splitUpcoming(await listMyReservations(user.id));

  // No env var? Use the host this request came in on, so a QR never points at localhost by mistake.
  const h = await headers();
  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL ?? `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
```

The README says `NEXT_PUBLIC_SITE_URL` is "where the site runs. QR codes link to `<site>/verify/<token>`".

Conventions: helpers in `src/lib/` are small pure functions with a Vitest file in `tests/unit/` (exemplar: `src/lib/format.ts` and `tests/unit/format.test.ts`). Tests use single quotes, no semicolons.

## Commands you will need

| Purpose | Command | Expected on success |
|---|---|---|
| Unit tests | `npm test` | all pass |
| Types | `npx tsc --noEmit` | exit 0 |
| Lint | `npx eslint src tests` | exit 0, no warnings |
| Build | `npm run build` | exit 0 |

## Scope

**In scope**:
- `src/lib/site-url.ts` (create)
- `tests/unit/site-url.test.ts` (create)
- `src/app/passes/page.tsx`

**Out of scope**: `.env.example`, `README.md` (behaviour for users is unchanged), `src/app/(auth)/actions.ts` (it also reads `NEXT_PUBLIC_SITE_URL`, with its own fallback; leave it).

## Git workflow

Branch `feat/usp-reservations-overhaul`; one commit `fix(passes): validate the site URL used in pass QR codes`; do not push.

## Steps

### Step 1: Create `src/lib/site-url.ts`

```ts
/**
 * The address that pass QR codes point at: NEXT_PUBLIC_SITE_URL when set, else the host this request
 * came in on. Throws instead of guessing, so a bad setup fails loudly rather than printing dead QR codes.
 */
export function siteUrl(env: string | undefined, header: (name: string) => string | null): string {
  const fromEnv = env?.trim().replace(/\/+$/, '')
  if (fromEnv) return fromEnv

  const host = header('host')?.trim()
  if (!host) throw new Error('Set NEXT_PUBLIC_SITE_URL: the request has no host header to build QR links from.')
  // Proxies may send "https,http" when several hops add the header; the first value is the client's.
  const proto = header('x-forwarded-proto')?.split(',')[0].trim() === 'https' ? 'https' : 'http'
  return `${proto}://${host}`
}
```

**Verify**: `npx tsc --noEmit` → exit 0.

### Step 2: Create `tests/unit/site-url.test.ts`

```ts
import { describe, expect, test } from 'vitest'
import { siteUrl } from '@/lib/site-url'

const headers = (h: Record<string, string>) => (name: string) => h[name] ?? null

describe('siteUrl', () => {
  test('the environment variable wins, without a trailing slash', () => {
    expect(siteUrl('https://courts.example.edu/', headers({ host: 'other' }))).toBe('https://courts.example.edu')
  })

  test('falls back to the request host', () => {
    expect(siteUrl(undefined, headers({ host: 'localhost:3000' }))).toBe('http://localhost:3000')
    expect(siteUrl('  ', headers({ host: 'courts.example.edu', 'x-forwarded-proto': 'https' }))).toBe(
      'https://courts.example.edu',
    )
  })

  test('uses the first value of a comma-separated forwarded protocol', () => {
    expect(siteUrl(undefined, headers({ host: 'a.test', 'x-forwarded-proto': 'https,http' }))).toBe('https://a.test')
  })

  test('only ever produces http or https', () => {
    expect(siteUrl(undefined, headers({ host: 'a.test', 'x-forwarded-proto': 'javascript' }))).toBe('http://a.test')
  })

  test('throws when there is nothing to build from', () => {
    expect(() => siteUrl(undefined, headers({}))).toThrow('NEXT_PUBLIC_SITE_URL')
  })
})
```

**Verify**: `npx vitest run tests/unit/site-url.test.ts` → 5 passed.

### Step 3: Use it in the page

In `src/app/passes/page.tsx` replace the five lines starting at the comment `// No env var?` (the `const h = await headers();` line and the `const siteUrl = ...` statement) with:

```tsx
  const h = await headers();
  const baseUrl = siteUrl(process.env.NEXT_PUBLIC_SITE_URL, (name) => h.get(name));
```

Add `import { siteUrl } from "@/lib/site-url";` with the other imports. In the loop below, the template string `` `${siteUrl}/verify/${r.checkInToken}` `` must now read `` `${baseUrl}/verify/${r.checkInToken}` ``.

**Verify**: `grep -n "siteUrl\|baseUrl" src/app/passes/page.tsx` → the import, one `siteUrl(` call, and one `baseUrl` use; `npx tsc --noEmit` → exit 0; `npm test` → all pass; `npx eslint src tests` → no warnings.

### Step 4: Build

**Verify**: `npm run build` → exit 0.

## Test plan

Five unit tests in Step 2 cover: env priority and trailing slash, host fallback with and without forwarded protocol, comma list, a non-http protocol value, and the missing-host error. The page itself is not unit-tested (it needs a signed-in session); the existing e2e `booking.spec.ts` does not open `/passes`, so there is no e2e change.

## Done criteria

- [ ] `npm test`, `npx tsc --noEmit`, `npx eslint src tests`, `npm run build` all exit 0
- [ ] `grep -n "x-forwarded-proto" src/app/passes/page.tsx` returns nothing
- [ ] `git status` shows only the three in-scope files
- [ ] `plans/README.md` status row updated

## STOP conditions

- The Drift check fails.
- `npm run build` fails because `headers()` is used differently in this Next version: read `node_modules/next/dist/docs/` for `headers` first (the repo's `AGENTS.md` warns that this Next.js differs from older versions) and report instead of guessing.
- You find other code that builds QR links (grep `verify/`), which this plan did not list.

## Maintenance notes

- The throw only happens when the env var is unset and the request has no `host` header, which a normal browser request never lacks. In production still set `NEXT_PUBLIC_SITE_URL` (README says so): host-based links trust the client-supplied `Host` header and are a fallback, not the source of truth.
- If a custom domain or a second site address is added, update the env var, not this helper.
