import { expect, test } from '@playwright/test'

// Reduced motion on a phone. Nothing may be stuck hidden, and nothing may log an error.
test.use({ reducedMotion: 'reduce', viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

test('the homepage is fully visible with reduced motion on a phone', async ({ page }) => {
  const errors: string[] = []
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()))
  page.on('pageerror', (error) => errors.push(String(error)))

  await page.goto('/')
  await page.waitForTimeout(1000)

  await expect(page.locator('#hero-heading')).toBeVisible()
  await expect(page.locator('#hero-heading')).toHaveText(/Book Your\s*Court$/) // a <br> sits between the words
  await expect(page.getByRole('heading', { name: 'Book your court' })).toBeVisible()
  await expect(page.locator('.shop-header')).toHaveCSS('opacity', '1')

  const stickers = page.locator('.hero-court__ball img')
  await expect(stickers).toHaveCount(4)
  for (let i = 0; i < 4; i++) await expect(stickers.nth(i)).toBeVisible()

  await page.locator('#courts').scrollIntoViewIfNeeded()
  const panels = page.locator('#courts .panel')
  await expect(panels).toHaveCount(4)
  for (let i = 0; i < 4; i++) {
    await panels.nth(i).scrollIntoViewIfNeeded()
    await expect(panels.nth(i).locator('.panel__bar')).toBeVisible()
    await expect(panels.nth(i).locator('.panel__bar')).toHaveCSS('opacity', '1')
  }

  expect(errors).toEqual([])
})
