import { expect, test } from '@playwright/test'
import { USERS, bookBlock, cancelAll, login, nextWeekday } from './helpers'

test.afterAll(async ({ browser }) => {
  await cancelAll(browser, USERS.student)
})

test('admin hears a new request, and the student sees the approval live', async ({ browser }) => {
  const adminContext = await browser.newContext()
  const admin = await adminContext.newPage()
  await login(admin, USERS.admin)
  await admin.goto('/admin')
  // Give the Realtime channel a moment to join before anything changes.
  await admin.waitForTimeout(3000)

  const studentContext = await browser.newContext()
  const student = await studentContext.newPage()
  await login(student, USERS.student)
  const { code } = await bookBlock(student, { facility: 'basketball', date: nextWeekday() })

  await expect(admin.getByText(`New request ${code}`)).toBeVisible({ timeout: 15_000 })

  await student.goto('/passes')
  await student.waitForTimeout(3000)
  await admin.click(`button[aria-label="Approve ${code}"]`)
  await expect(student.getByText(`${code} is confirmed`)).toBeVisible({ timeout: 15_000 })

  await adminContext.close()
  await studentContext.close()
})
