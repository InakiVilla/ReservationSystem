import { expect, test } from '@playwright/test'

for (const width of [375, 1280]) {
  test(`an unknown address says so and offers a way back at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    const response = await page.goto('/no-such-page')
    expect(response!.status()).toBe(404)

    const main = page.locator('main')
    await expect(main.getByRole('heading', { name: 'Out of bounds' })).toBeVisible()
    await expect(main.getByRole('link', { name: 'Find a court' })).toHaveAttribute('href', '/#courts')
    await expect(main.getByRole('link', { name: 'My bookings' })).toHaveAttribute('href', '/passes')
    await expect(main.locator('.lost__ball')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  })
}
