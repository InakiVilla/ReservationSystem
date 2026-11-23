import { expect, test } from '@playwright/test'
import { USERS, bookBlock, cancelAll, login, nextWeekday } from './helpers'

test.describe.configure({ mode: 'serial' })

test.beforeAll(async ({ browser }) => {
  await cancelAll(browser, USERS.student)
})
test.afterAll(async ({ browser }) => {
  await cancelAll(browser, USERS.student)
})

test('cancelling asks in a dialog, Escape keeps the booking, confirming cancels it', async ({ page }) => {
  await login(page, USERS.student)
  const { code } = await bookBlock(page, { facility: 'basketball', date: nextWeekday() })

  await page.goto('/passes')
  const trigger = page.locator('.pass-actions').getByRole('button', { name: 'Cancel booking' })
  await trigger.click()
  const dialog = page.getByRole('alertdialog')
  await expect(dialog).toBeVisible()
  await expect(dialog).toContainText(code)

  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(trigger).toBeVisible()

  await trigger.click()
  await dialog.getByRole('button', { name: 'Cancel booking' }).click()
  await expect(page.getByText('Booking cancelled.')).toBeVisible()
})
