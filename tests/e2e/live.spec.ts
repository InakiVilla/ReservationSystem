import { expect, test } from '@playwright/test'
import { USERS, bookBlock, bookingUrl, cancelAll, login, nextWeekday } from './helpers'

test.afterAll(async ({ browser }) => {
  await cancelAll(browser, USERS.student)
  await cancelAll(browser, USERS.student2)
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
  await admin.getByRole('button', { name: 'Approve anyway' }).click() // basketball has a fee nobody has checked yet
  await expect(student.getByText(`${code} is approved`)).toBeVisible({ timeout: 15_000 })

  await adminContext.close()
  await studentContext.close()
})

test('a block someone else books turns taken without a reload, and the pick is dropped out loud', async ({ browser }) => {
  const watcherContext = await browser.newContext()
  const watcher = await watcherContext.newPage()
  await login(watcher, USERS.student)
  await watcher.goto(bookingUrl('volleyball', nextWeekday()))
  const block = watcher.locator('label.slot:not(.is-taken)').first()
  const time = (await block.locator('time').getAttribute('datetime'))!
  await block.click()
  await expect(watcher.locator('.send')).toBeVisible()

  const otherContext = await browser.newContext()
  const other = await otherContext.newPage()
  await login(other, USERS.student2)
  expect((await bookBlock(other, { facility: 'volleyball', date: nextWeekday() })).time).toBe(time)

  await expect(watcher.locator('label.slot', { has: watcher.locator(`time[datetime="${time}"]`) })).toHaveClass(/is-taken/, { timeout: 15_000 })
  await expect(watcher.getByText(/is no longer open/)).toBeVisible()
  await expect(watcher.locator('.send')).toHaveCount(0)

  await watcherContext.close()
  await otherContext.close()
})
