import { expect, test } from '@playwright/test'

test.use({ viewport: { width: 1440, height: 900 } })

test('the facility cards lead with a photo and stay still', async ({ page }) => {
  await page.goto('/')
  await page.locator('#facilities').scrollIntoViewIfNeeded()
  await page.mouse.move(0, 0)

  const cards = page.locator('.facility-card')
  await expect(cards).toHaveCount(4)
  for (let i = 0; i < 4; i++) {
    const card = cards.nth(i)
    await expect(card.locator('img')).toHaveCount(1)
    await expect(card.locator('img')).toBeVisible()
    const src = decodeURIComponent((await card.locator('img').getAttribute('src')) ?? '')
    expect(src).toContain('/photos/')
    await expect(card).toHaveCSS('transform', 'none')
  }

  const imgSrcs = await page.locator('#facilities img').evaluateAll((els) => els.map((e) => decodeURIComponent((e as HTMLImageElement).src)))
  expect(imgSrcs.filter((s) => s.includes('sticker'))).toEqual([])
  await expect(page.locator('.gravity-trail, .sticker-heading, .intro-photo')).toHaveCount(0)

  const football = cards.filter({ hasText: 'Football' })
  await expect(football).toHaveCount(1)
  await expect(football.locator('a[href^="/booking"]')).toHaveCount(0)
  await expect(football.getByText('Ask facility staff')).toHaveCount(1)

  const others = cards.filter({ hasNotText: 'Football' })
  for (let i = 0; i < 3; i++) {
    const link = others.nth(i).locator('a[href^="/booking"]')
    await expect(link).toHaveCount(1)
    await expect(link).toHaveText('Reserve')
  }

  await expect(page.getByRole('heading', { name: 'Choose your home court', exact: true })).toBeVisible()
})
