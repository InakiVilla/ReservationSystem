import { expect, test } from '@playwright/test'

test.use({ viewport: { width: 1440, height: 900 } })

test('the hero intro lands: headline, balls, then the header', async ({ page }) => {
  const errors: string[] = []
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  page.on('pageerror', (e) => errors.push(String(e)))

  await page.goto('/')
  await page.locator('.hero-court').evaluate((hero) =>
    Promise.all(
      hero.getAnimations({ subtree: true })
        .filter((a) => a.effect!.getComputedTiming().iterations !== Infinity)
        .map((a) => a.finished),
    ),
  )
  await expect(page.locator('#hero-heading')).toHaveText(/^Book Your\s*Court$/)
  await expect(page.locator('.poster-line, .poster-star, .court-ring, .corner-arc, .halftone, .hero-serial')).toHaveCount(0)

  const stickers = page.locator('.hero-court__ball')
  await expect(stickers).toHaveCount(4)
  for (let i = 0; i < 4; i++) await expect(stickers.nth(i)).toBeVisible()
  await expect.poll(() => page.locator('.shop-header').evaluate((e) => getComputedStyle(e).opacity), { timeout: 4000 }).toBe('1')
  expect(errors).toEqual([])
})

test.describe('before any script has loaded', () => {
  test.use({ javaScriptEnabled: false })

  test('the headline, the way in and the header are already there', async ({ page }) => {
    await page.goto('/')
    // A slow phone sits in this state for seconds, so nothing here may wait for JavaScript.
    await expect(page.locator('#hero-heading')).toBeVisible()
    await expect(page.getByRole('main').getByRole('link', { name: 'Find a court' })).toBeVisible()
    await expect(page.locator('.hero-court__actions')).toHaveCSS('opacity', '1')
    await expect(page.locator('.shop-header')).toHaveCSS('opacity', '1')
  })
})
