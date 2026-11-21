import { expect, test } from '@playwright/test'
import { USERS, bookingUrl, login, nextWeekday } from './helpers'

test.use({ viewport: { width: 1440, height: 900 } })

test.describe('booking controls', () => {
  test.beforeEach(async ({ page }) => {
    await login(page, USERS.student)
  })

  test('facility, date and time blocks are real radio and checkbox controls', async ({ page }) => {
    const date = nextWeekday()
    await page.goto(bookingUrl('basketball', date))

    const facility = page.getByRole('radiogroup', { name: 'Facility' })
    await expect(facility.getByRole('radio', { name: /Basketball/ })).toHaveAttribute('aria-checked', 'true')

    const dates = page.getByRole('radiogroup', { name: 'Date' })
    const checkedDate = dates.getByRole('radio', { checked: true })
    await expect(checkedDate).toHaveCount(1)

    const blocks = page.getByRole('group', { name: 'Time blocks' })
    const boxes = blocks.getByRole('checkbox')
    expect(await boxes.count()).toBeGreaterThan(0)
    expect(await page.locator('button.slot-choice').count()).toBe(await boxes.count())

    await checkedDate.focus()
    await page.keyboard.press('ArrowRight')
    await expect(page).not.toHaveURL(new RegExp(`date=${date}`))
    await expect(page).toHaveURL(/date=\d{4}-\d{2}-\d{2}/)
  })

  test('picking a block checks it and shows an animated total', async ({ page }) => {
    await page.goto(bookingUrl('basketball', nextWeekday()))
    const slot = page.locator('button.slot-choice:not([disabled])').first()
    await slot.click()
    await expect(slot).toHaveAttribute('aria-checked', 'true')
    await expect(page.locator('number-flow-react').first()).toBeVisible()
  })

  test('pickleball courts are a radio group', async ({ page }) => {
    await page.goto(bookingUrl('pickleball', nextWeekday()))
    const courts = page.getByRole('radiogroup', { name: 'Court' })
    expect(await courts.getByRole('radio').count()).toBeGreaterThanOrEqual(2)
    await courts.getByRole('radio', { name: /Court 2/ }).click()
    await expect(courts.getByRole('radio', { name: /Court 2/ })).toHaveAttribute('aria-checked', 'true')
  })
})
