import { expect, test } from '@playwright/test'
import { USERS, login } from './helpers'

test.describe('account menu (desktop)', () => {
  test.use({ viewport: { width: 1440, height: 900 } })

  test('opens by keyboard, moves with arrows, closes with Escape and outside click', async ({ page }) => {
    await login(page, USERS.student)
    await page.goto('/')
    const trigger = page.getByRole('button', { name: 'Alex' })
    await trigger.focus()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('menu')).toBeVisible()
    // Base UI focuses the first item when the menu opens by keyboard; arrows then move through the rest.
    await expect(page.getByRole('menuitem', { name: 'Account' })).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(page.getByRole('menuitem', { name: 'Sign out' })).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('menu')).toBeHidden()
    await expect(trigger).toBeFocused()

    await trigger.click()
    await expect(page.getByRole('menu')).toBeVisible()
    await page.mouse.click(5, 400)
    await expect(page.getByRole('menu')).toBeHidden()
  })
})

test.describe('sign out from the menu', () => {
  test.use({ viewport: { width: 1440, height: 900 } })

  test('lands on the homepage signed out', async ({ page }) => {
    await login(page, USERS.student)
    await page.goto('/')
    await page.getByRole('button', { name: 'Alex' }).click()
    await page.getByRole('menuitem', { name: 'Sign out' }).click()
    await expect(page).toHaveURL('http://localhost:3000/')
    await expect(page.getByRole('link', { name: 'Sign in' }).first()).toBeVisible()
    await expect(page.getByRole('button', { name: 'Alex' })).toHaveCount(0)
  })
})

test.describe('mobile menu (phone)', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })

  test('opens as a drawer, closes with Escape, closes on navigation', async ({ page }) => {
    await page.goto('/')
    const open = page.getByRole('button', { name: 'Open menu' })
    await open.click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    for (const name of ['Find a court', 'My bookings', 'Sign in', 'Reserve now']) {
      await expect(dialog.getByRole('link', { name })).toBeVisible()
    }
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(open).toBeFocused()

    await open.click()
    await dialog.getByRole('link', { name: 'Find a court' }).click()
    await expect(dialog).toBeHidden()
  })
})
