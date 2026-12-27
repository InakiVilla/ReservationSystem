import { expect, test } from '@playwright/test'
import { USERS, bookBlock, bookingUrl, cancelAll, login, nextWeekday } from './helpers'

test.describe.configure({ mode: 'serial' })

test.beforeAll(async ({ browser }) => {
  await cancelAll(browser, USERS.student)
})
test.afterAll(async ({ browser }) => {
  await cancelAll(browser, USERS.student)
})

test('a student reads why staff cancelled their booking', async ({ page, browser }) => {
  await login(page, USERS.student)
  const { code } = await bookBlock(page, { facility: 'basketball', date: nextWeekday() })

  const adminContext = await browser.newContext()
  const admin = await adminContext.newPage()
  await login(admin, USERS.admin)
  await admin.goto('/admin')
  await admin.click(`button[aria-label="Approve ${code}"]`)
  await admin.getByRole('button', { name: 'Approve anyway' }).click()
  await admin.getByRole('button', { name: /^Approved/ }).click()
  await admin.click(`button[aria-label="Cancel ${code}"]`)
  await admin.getByRole('dialog').getByLabel('Note for the requester').fill('The court is flooded')
  await admin.getByRole('dialog').getByRole('button', { name: 'Cancel booking' }).click()
  await expect(admin.locator('[data-sonner-toast]', { hasText: `Cancelled ${code}` })).toBeVisible()
  await adminContext.close()

  await page.goto('/passes')
  await expect(page.locator('.mine-notices')).toContainText('booking cancelled')
  await expect(page.locator('.mine-notices')).toContainText('Staff: The court is flooded')
})

test('an account that is not staff is told it cannot check passes, not that the pass is fake', async ({ page }) => {
  // The database hides other people's passes, so to a student any pass at all looks like an unknown code.
  await login(page, USERS.student2)
  await page.goto('/verify/0000000000000000')
  await expect(page.getByRole('heading', { name: "Can't check" })).toBeVisible()
  await expect(page.getByText('does not match any booking')).toHaveCount(0)
})

test('a lost connection keeps the page and the picks, and a reload brings them back', async ({ page, context }) => {
  await login(page, USERS.student)
  await page.goto(bookingUrl('pickleball', nextWeekday()))
  const slot = page.locator('label.slot:not(.is-taken)').first()
  await slot.click()
  await expect(slot.locator('input')).toBeChecked()

  await context.setOffline(true)
  await page.getByRole('button', { name: 'Send without sliding' }).click()
  await expect(page.getByText(/Lost the connection/)).toBeVisible()
  await expect(slot.locator('input')).toBeChecked()

  await context.setOffline(false)
  await page.reload()
  await expect(page.locator('label.slot input:checked')).toHaveCount(1)
})

test('a session that ran out sends the person to sign in, and back to their picks', async ({ page, context }) => {
  await login(page, USERS.student)
  await page.goto(bookingUrl('pickleball', nextWeekday()))
  await page.locator('label.slot:not(.is-taken)').first().click()
  await context.clearCookies()
  await page.getByRole('button', { name: 'Send without sliding' }).click()
  await expect(page).toHaveURL(/\/login\?next=/)
  await page.fill('input[name="email"]', USERS.student)
  await page.fill('input[name="password"]', 'password123')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page).toHaveURL(/\/booking\?facility=pickleball/)
  await expect(page.locator('label.slot input:checked')).toHaveCount(1)
})
