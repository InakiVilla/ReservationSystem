import { expect, test } from '@playwright/test'

test.use({ viewport: { width: 1440, height: 900 } })

type Win = Window & { __done?: boolean }

test('the hero intro lands: headline, balls, then the header', async ({ page }) => {
  const errors: string[] = []
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  page.on('pageerror', (e) => errors.push(String(e)))
  await page.addInitScript(() => addEventListener('hero:headline-done', () => ((window as Win).__done = true)))

  await page.goto('/')
  await page.waitForFunction(() => (window as Win).__done, null, { timeout: 5000 })
  await expect(page.locator('#hero-heading .hero-mask')).toHaveCount(0)
  await expect(page.locator('#hero-heading')).toHaveText(/^Book Your\s*Court$/)
  await expect(page.locator('.poster-line, .poster-star, .court-ring, .corner-arc, .halftone, .hero-serial')).toHaveCount(0)

  const stickers = page.locator('.hero-court__ball')
  await expect(stickers).toHaveCount(4)
  for (let i = 0; i < 4; i++) await expect(stickers.nth(i)).toBeVisible()
  await expect.poll(() => page.locator('.shop-header').evaluate((e) => getComputedStyle(e).opacity), { timeout: 4000 }).toBe('1')
  expect(errors).toEqual([])
})
