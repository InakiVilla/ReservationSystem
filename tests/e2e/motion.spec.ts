import { expect, test } from '@playwright/test'

// Review focus 5: reduced motion on a phone. Nothing may be stuck hidden, and nothing may log an error.
test.use({ reducedMotion: 'reduce', viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

test('the homepage is fully visible with reduced motion on a phone', async ({ page }) => {
  const errors: string[] = []
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()))
  page.on('pageerror', (error) => errors.push(String(error)))

  await page.goto('/')
  await page.waitForTimeout(1000)

  await expect(page.locator('#hero-heading')).toBeVisible()
  await expect(page.locator('#hero-heading')).toHaveText(/BOOK\s*YOUR COURT$/) // a <br> sits between the words
  await expect(page.getByRole('heading', { name: 'Book your court' })).toBeVisible()

  const stickers = page.locator('.hero-poster img.hero-sticker')
  await expect(stickers).toHaveCount(4)
  for (let i = 0; i < 4; i++) await expect(stickers.nth(i)).toBeVisible()

  await page.locator('#facilities').scrollIntoViewIfNeeded()
  const cards = page.locator('.facility-card')
  await expect(cards).toHaveCount(4)
  for (let i = 0; i < 4; i++) {
    await expect(cards.nth(i)).toBeVisible()
    await expect(cards.nth(i)).toHaveCSS('opacity', '1')
  }

  await page.locator('#ball-dock').scrollIntoViewIfNeeded()
  const balls = page.locator('#ball-dock img')
  await expect(balls).toHaveCount(4)
  for (let i = 0; i < 4; i++) {
    await expect(balls.nth(i)).toBeVisible()
    expect(await balls.nth(i).getAttribute('src')).toContain('/balls/')
  }

  expect(errors).toEqual([])
})
