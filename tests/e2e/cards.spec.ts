import { expect, test } from '@playwright/test'

test.use({ viewport: { width: 1440, height: 900 } })

test('the wall has one colored panel per court, each with its cutout', async ({ page }) => {
  await page.goto('/')
  await page.locator('#courts').scrollIntoViewIfNeeded()
  await expect(page.getByRole('heading', { name: 'Pick a court', exact: true })).toBeVisible()

  const panels = page.locator('#courts .panel')
  await expect(panels).toHaveCount(4)
  for (let i = 0; i < 4; i++) {
    const src = decodeURIComponent((await panels.nth(i).locator('img').getAttribute('src')) ?? '')
    expect(src).toContain('/balls/')
  }

  const football = panels.filter({ hasText: 'Football' })
  await expect(football).toHaveAttribute('aria-disabled', 'true')
  await expect(football).toContainText('Ask facility staff')

  const others = page.locator('#courts a.panel')
  await expect(others).toHaveCount(3)
  for (let i = 0; i < 3; i++) await expect(others.nth(i)).toHaveAttribute('href', /^\/booking\?facility=/)
})
