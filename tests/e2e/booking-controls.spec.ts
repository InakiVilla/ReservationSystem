import { expect, test } from '@playwright/test'
import { USERS, bookingUrl, login, nextWeekday } from './helpers'

test.use({ viewport: { width: 1440, height: 900 } })

test.describe('booking controls', () => {
  test.beforeEach(async ({ page }) => {
    await login(page, USERS.student)
  })

  test('days and time blocks are real radio and checkbox controls', async ({ page }) => {
    const date = nextWeekday()
    await page.goto(bookingUrl('basketball', date))
    await expect(page.locator('h1')).toHaveText('Basketball')

    const checkedDate = page.locator('.days').getByRole('radio', { checked: true })
    await expect(checkedDate).toHaveCount(1)

    // Rows slide in on load; count them once they are visible.
    await expect(page.locator('label.slot').last()).toBeVisible()
    const boxes = page.locator('.slots').getByRole('checkbox')
    expect(await boxes.count()).toBeGreaterThan(0)
    expect(await page.locator('label.slot').count()).toBe(await boxes.count())

    await checkedDate.focus()
    await page.keyboard.press('ArrowRight')
    await expect(page).not.toHaveURL(new RegExp(`date=${date}`))
    await expect(page).toHaveURL(/date=\d{4}-\d{2}-\d{2}/)
  })

  test('picking a block checks it and shows an animated total', async ({ page }) => {
    await page.goto(bookingUrl('basketball', nextWeekday()))
    const slot = page.locator('label.slot:not(.is-taken)').first()
    await slot.click()
    await expect(slot.locator('input')).toBeChecked()
    await expect(page.locator('.send number-flow-react')).toBeVisible()
  })

  test('pickleball courts are a radio group', async ({ page }) => {
    await page.goto(bookingUrl('pickleball', nextWeekday()))
    const courts = page.getByRole('radiogroup', { name: 'Court' })
    expect(await courts.getByRole('radio').count()).toBeGreaterThanOrEqual(2)
    await courts.getByRole('radio', { name: /Court B/ }).click()
    await expect(courts.getByRole('radio', { name: /Court B/ })).toBeChecked()
  })
})
