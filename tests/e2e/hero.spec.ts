import { expect, test } from '@playwright/test'

test.use({ viewport: { width: 1440, height: 900 } })

type Win = Window & { __done?: boolean }

test('the headline drops in one piece, then the stickers peel on', async ({ page }) => {
  const errors: string[] = []
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  page.on('pageerror', (e) => errors.push(String(e)))
  await page.addInitScript(() => addEventListener('hero:headline-done', () => ((window as Win).__done = true)))

  await page.goto('/')
  // Stickers wait, fully transparent, until the headline is done.
  const stickers = page.locator('.hero-sticker')
  await expect(stickers).toHaveCount(4)
  const before = await stickers.evaluateAll((els) => els.map((e) => getComputedStyle(e).opacity))
  const alreadyDone = await page.evaluate(() => !!(window as Win).__done)
  if (!alreadyDone) expect(before).toEqual(['0', '0', '0', '0'])

  await page.waitForFunction(() => (window as Win).__done, null, { timeout: 5000 })
  await expect(page.locator('#hero-heading .hero-mask')).toHaveCount(0)
  await expect(page.locator('#hero-heading')).toHaveText(/^BOOK\s*YOUR COURT$/)
  await expect(page.locator('.poster-line, .poster-star, .court-ring, .corner-arc, .halftone, .hero-serial')).toHaveCount(0)

  const webgl2 = await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'))
  if (webgl2) {
    await expect(page.locator('.hero-peel')).toHaveCount(4, { timeout: 5000 })
  } else {
    await expect(page.locator('.hero-poster--plain')).toHaveCount(1)
    for (let i = 0; i < 4; i++) await expect.poll(() => stickers.nth(i).evaluate((e) => getComputedStyle(e).opacity), { timeout: 2000 }).toBe('1')
  }
  expect(errors).toEqual([])
})

test('without JavaScript the stickers are visible', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1440, height: 900 } })
  const page = await context.newPage()
  await page.goto('/')
  const opacities = await page.locator('.hero-sticker').evaluateAll((els) => els.map((e) => getComputedStyle(e).opacity))
  expect(opacities).toEqual(['1', '1', '1', '1'])
  await context.close()
})
