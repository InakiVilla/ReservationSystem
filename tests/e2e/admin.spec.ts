import { expect, test } from '@playwright/test'
import { USERS, bookBlock, cancelAll, login, manilaToday, nextWeekday, tokenFor } from './helpers'

test.describe.configure({ mode: 'serial' })

test.beforeAll(async ({ browser }) => {
  await cancelAll(browser, USERS.student)
})
test.afterAll(async ({ browser }) => {
  await cancelAll(browser, USERS.student)
})

test('a non-admin who opens /admin lands on the homepage', async ({ page }) => {
  await login(page, USERS.student)
  await page.goto('/admin')
  await expect(page).toHaveURL('http://localhost:3000/')
})

test('an admin approves a request and the student gets a QR pass', async ({ page, browser }) => {
  const code = await (async () => {
    await login(page, USERS.student)
    return bookBlock(page, { facility: 'basketball', date: nextWeekday(), time: '9:00–11:00 PM' })
  })()

  const adminContext = await browser.newContext()
  const admin = await adminContext.newPage()
  await login(admin, USERS.admin)
  await admin.goto('/admin')
  await admin.click(`button[aria-label="Approve ${code}"]`)
  await expect(admin.locator(`#req-${code} .admin-state`)).toHaveText('Approved')
  await adminContext.close()

  await page.goto('/passes')
  await expect(page.locator('.pass-card__top')).toContainText(/confirmed/i)
  await expect(page.locator('img.qr-svg')).toHaveAttribute('src', /^data:image\/svg\+xml/)
})

test('an admin checks a student in from the scanned link', async ({ page, browser }) => {
  // Check-in only works on the booking day, so this needs a block that is still open today.
  await login(page, USERS.student)
  await page.goto(`/booking?facility=pickleball&date=${manilaToday()}`)
  const slot = page.locator('button.slot-choice:not([disabled])').first()
  test.skip((await slot.count()) === 0, 'No open pickleball block is left today (after hours in Manila).')
  await slot.click()
  await page.click('button:has-text("Send request")')
  await page.waitForSelector('.request-success')
  const code = (await page.locator('.request-success .eyebrow').innerText()).trim()

  const adminContext = await browser.newContext()
  const admin = await adminContext.newPage()
  await login(admin, USERS.admin)
  await admin.goto('/admin')
  await admin.click(`button[aria-label="Approve ${code}"]`)
  await expect(admin.locator(`#req-${code} .admin-state`)).toHaveText('Approved')

  const token = await tokenFor(USERS.student, code)
  await admin.goto(`/verify/${token}`)
  await admin.click('button:has-text("Check in")')
  await expect(admin.locator('dd:has-text("CHECKED IN")')).toBeVisible()
  await adminContext.close()
})
