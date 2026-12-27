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
  await expect(page).toHaveURL('/')
})

test('an admin approves a request and the student gets a QR pass', async ({ page, browser }) => {
  await login(page, USERS.student)
  const { code } = await bookBlock(page, { facility: 'basketball', date: nextWeekday() })

  const adminContext = await browser.newContext()
  const admin = await adminContext.newPage()
  await login(admin, USERS.admin)
  await admin.goto('/admin')
  await admin.click(`button[aria-label="Approve ${code}"]`)
  await admin.getByRole('button', { name: 'Approve anyway' }).click() // basketball has a fee nobody has checked yet
  await admin.getByRole('button', { name: /^Approved/ }).click() // the desk opens on what is still waiting
  await expect(admin.locator(`#req-${code} .admin-state`)).toHaveText('Approved')

  // The booking is for a later day, so at the door today the pass must be refused.
  await admin.goto(`/verify/${await tokenFor(USERS.student, code)}`)
  await expect(admin.getByRole('heading', { name: 'Not today' })).toBeVisible()
  await expect(admin.getByRole('button', { name: 'Check in' })).toHaveCount(0)
  await adminContext.close()

  await page.goto('/passes')
  // Visible only: while the page streams in, Next keeps a hidden second copy for a moment.
  await expect(page.locator('.pass-intro:visible')).toContainText(/booked/i)
  await expect(page.locator('.plate img:visible')).toHaveAttribute('src', /^data:image\/svg\+xml/)
})

test('an admin checks a student in from the scanned link', async ({ page, browser }) => {
  // Check-in only works on the booking day, so this needs a block that is still open today.
  await login(page, USERS.student)
  await page.goto(`/booking?facility=pickleball&date=${manilaToday()}`)
  const slot = page.locator('label.slot:not(.is-taken)').first()
  test.skip((await slot.count()) === 0, 'No open pickleball block is left today (after hours in Manila).')
  await slot.click()
  await page.getByRole('button', { name: 'Send without sliding' }).click()
  await page.waitForSelector('.sheet--done')
  const code = (await page.locator('.done-code b').innerText()).trim()

  const adminContext = await browser.newContext()
  const admin = await adminContext.newPage()
  await login(admin, USERS.admin)
  await admin.goto('/admin')
  await admin.click(`button[aria-label="Approve ${code}"]`)
  await admin.getByRole('button', { name: /^Approved/ }).click() // the desk opens on what is still waiting
  await expect(admin.locator(`#req-${code} .admin-state`)).toHaveText('Approved')

  const token = await tokenFor(USERS.student, code)
  await admin.goto(`/verify/${token}`)
  await admin.click('button:has-text("Check in")')
  await expect(admin.locator('.door__done')).toBeVisible()

  // The same code again, from a friend's screenshot say, must not look like a fresh check-in.
  await admin.reload()
  await expect(admin.getByRole('heading', { name: 'Already used' })).toBeVisible()
  await admin.getByRole('button', { name: /Undo the check-in/ }).click()
  await expect(admin.getByRole('button', { name: 'Check in', exact: true })).toBeVisible()
  await adminContext.close()
})
