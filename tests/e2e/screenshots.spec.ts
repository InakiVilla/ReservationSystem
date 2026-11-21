import { test } from '@playwright/test'
import { USERS, login } from './helpers'

// Verification screenshots. Skipped unless SHOTS is set: SHOTS=1 npx playwright test tests/e2e/screenshots.spec.ts
test.skip(!process.env.SHOTS, 'Set SHOTS=1 to capture screenshots.')

const pages = [
  ['home', '/'],
  ['booking', '/booking'],
  ['passes', '/passes'],
  ['credits', '/credits'],
] as const
const sizes = [
  [1440, 900],
  [390, 844],
] as const

for (const [width, height] of sizes) {
  test(`screenshots at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await login(page, USERS.student)
    for (const [name, path] of pages) {
      await page.goto(path)
      await page.waitForLoadState('networkidle')
      await page.waitForTimeout(2500) // let the hero drop and the balls settle
      // The fixed page-transition cover waits just below the viewport; a full-page capture would stretch it into view.
      await page.addStyleTag({ content: '.page-cover { display: none !important; }' })
      await page.screenshot({ path: `docs/verification-2026-11/${name}-${width}.png`, fullPage: true })
    }
  })
}
