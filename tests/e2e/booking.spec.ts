import { expect, test } from '@playwright/test'
import { USERS, bookBlock, bookingUrl, cancelAll, login, nextWeekday } from './helpers'

test.describe.configure({ mode: 'serial' })

test.beforeAll(async ({ browser }) => {
  await cancelAll(browser, USERS.student)
})
test.afterAll(async ({ browser }) => {
  await cancelAll(browser, USERS.student)
})

test('a student books a block, then another student sees it held', async ({ page, browser }) => {
  const date = nextWeekday()
  await login(page, USERS.student)

  const code = await bookBlock(page, { facility: 'basketball', date, time: '7:00–9:00 PM' })
  expect(code).toMatch(/USP-\d{4}-\d{3}/)
  await expect(page.locator('.request-success')).toContainText('Total due')
  await expect(page.locator('.request-success')).toContainText('₱180.00')

  await page.goto('/passes')
  await expect(page.locator('.pass-card__top')).toContainText(/pending/i)
  await expect(page.locator('.pass-card__top')).toContainText(/review/i)

  const other = await browser.newContext()
  const otherPage = await other.newPage()
  await login(otherPage, USERS.student2)
  await otherPage.goto(bookingUrl('basketball', date))
  const slot = otherPage.locator('button.slot-choice:has-text("7:00–9:00 PM")')
  await expect(slot).toBeDisabled()
  await expect(slot).toContainText('Held')
  await other.close()
})

test('the time list sits right under the dates', async ({ page }) => {
  await login(page, USERS.student)
  await page.goto(bookingUrl('basketball', nextWeekday()))
  const dates = await page.locator('.date-row').boundingBox()
  const heading = await page.getByRole('heading', { name: 'Choose a time' }).boundingBox()
  // With the bug, the wrapper around .date-row stretched to ~1000px, so this gap was ~750px
  // whatever the number of slots. Fixed, it is the divider plus margins (~100px).
  expect(heading!.y - (dates!.y + dates!.height)).toBeLessThan(160)
})

test('the booking page has one headline, photo thumbnails and plain counts', async ({ page }) => {
  await login(page, USERS.student)
  await page.goto(bookingUrl('pickleball', nextWeekday()))
  await expect(page.locator('h1')).toHaveCount(1)
  await expect(page.locator('h1')).toHaveText(/^Make your\s*next move$/)
  await expect(page.locator('.booking-aside h2')).toHaveCount(0)

  const srcs = await page.locator('img').evaluateAll((els) => els.map((e) => decodeURIComponent((e as HTMLImageElement).src)))
  expect(srcs.filter((s) => s.includes('sticker'))).toEqual([])

  const slots = page.locator('button.slot-choice:not([disabled])')
  await slots.nth(0).click()
  await expect(page.locator('.request-bar')).toContainText('1 block')
  if ((await slots.count()) > 1) {
    await slots.nth(1).click()
    await expect(page.locator('.request-bar')).toContainText('2 blocks')
  }
})
