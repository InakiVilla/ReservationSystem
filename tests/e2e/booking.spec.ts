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

  const { code, time } = await bookBlock(page, { facility: 'basketball', date })
  expect(code).toMatch(/USP-\d{4}-\d{3}/)
  await expect(page.locator('.sheet--done')).toContainText('Request sent')
  await expect(page.locator('.sheet--done')).toContainText('₱180.00')

  await page.goto('/passes')
  await expect(page.locator('.pass-intro')).toContainText('Request sent')
  await expect(page.locator('.pass-intro')).toContainText(/Pay ₱180.*at the facility desk before/)

  const other = await browser.newContext()
  const otherPage = await other.newPage()
  await login(otherPage, USERS.student2)
  await otherPage.goto(bookingUrl('basketball', date))
  const slot = otherPage.locator(`label.slot:has(time[datetime="${time}"])`)
  await expect(slot.locator('input')).toBeDisabled()
  await expect(slot).toContainText('On hold')
  await other.close()
})

test('the time list sits right under the dates', async ({ page }) => {
  await login(page, USERS.student)
  await page.goto(bookingUrl('basketball', nextWeekday()))
  const dates = await page.locator('.days').boundingBox()
  const heading = await page.getByRole('heading', { name: 'Pick a time' }).boundingBox()
  // Once, a stretched wrapper put ~750px between them whatever the number of slots.
  expect(heading!.y - (dates!.y + dates!.height)).toBeLessThan(160)
})

test('the booking page has one headline, no stickers and plain counts', async ({ page }) => {
  await login(page, USERS.student)
  await page.goto(bookingUrl('pickleball', nextWeekday()))
  await expect(page.locator('h1')).toHaveCount(1)
  await expect(page.locator('h1')).toHaveText('Pickleball')

  const srcs = await page.locator('img').evaluateAll((els) => els.map((e) => decodeURIComponent((e as HTMLImageElement).src)))
  expect(srcs.filter((s) => s.includes('sticker'))).toEqual([])

  const slots = page.locator('label.slot:not(.is-taken)')
  await slots.nth(0).click()
  await expect(page.locator('.send')).toContainText('Free')
  if ((await slots.count()) > 1) {
    await slots.nth(1).click()
    await expect(page.locator('.send')).toContainText('2 blocks')
  }
})
