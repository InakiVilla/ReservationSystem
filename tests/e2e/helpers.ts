import { createClient } from '@supabase/supabase-js'
import { expect, type Browser, type Page } from '@playwright/test'

export const USERS = {
  student: 'student@usp.test',
  student2: 'student2@usp.test',
  admin: 'admin@usp.test',
} as const
export const PASSWORD = 'password123'

export async function login(page: Page, email: string) {
  await page.goto('/login')
  await page.fill('input[name=email]', email)
  await page.fill('input[name=password]', PASSWORD)
  await page.click('.auth-card button[type=submit]')
  await page.waitForURL((url) => !url.pathname.startsWith('/login'))
}

/** Today in Manila as YYYY-MM-DD. */
export const manilaToday = () => new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10)

/** The next Monday to Friday after today, in Manila. */
export function nextWeekday(): string {
  const d = new Date(Date.now() + 8 * 3600e3)
  do d.setUTCDate(d.getUTCDate() + 1)
  while ([0, 6].includes(d.getUTCDay()))
  return d.toISOString().slice(0, 10)
}

export const bookingUrl = (facility: string, date: string) => `/booking?facility=${facility}&date=${date}`

/** Books the first open block (the shared dev DB may hold others), returns its code and time label. */
export async function bookBlock(page: Page, opts: { facility: string; date: string }) {
  await page.goto(bookingUrl(opts.facility, opts.date))
  const slot = page.locator('label.slot:not(.is-taken)').first()
  // The block's start instant; other pages find the same row by it.
  const time = (await slot.locator('time').getAttribute('datetime'))!
  await slot.click()
  await page.getByRole('slider', { name: 'Slide to send request' }).press('End')
  await page.waitForSelector('.sheet--done')
  const code = (await page.locator('.done-code b').innerText()).trim()
  return { code, time }
}

/** Cancels every upcoming request the user has, so the next run starts with free slots. */
export async function cancelAll(browser: Browser, email: string) {
  const context = await browser.newContext()
  const page = await context.newPage()
  await login(page, email)
  for (let i = 0; i < 20; i++) {
    await page.goto('/passes')
    const cancel = page.locator('.pass-actions button:has-text("Cancel booking")')
    if ((await cancel.count()) === 0) break
    await cancel.click()
    await page.getByRole('alertdialog').getByRole('button', { name: 'Cancel booking' }).click()
    await expect(page.getByText('Booking cancelled.')).toBeVisible()
  }
  await context.close()
}

/** Reads the check-in token of one of the user's own reservations, through their own session. */
export async function tokenFor(email: string, code: string): Promise<string> {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  )
  const { error: signInError } = await supabase.auth.signInWithPassword({ email, password: PASSWORD })
  if (signInError) throw signInError
  const { data, error } = await supabase
    .from('reservations')
    .select('check_in_tokens ( token )')
    .eq('code', code)
    .single()
  if (error) throw error
  const token = (data.check_in_tokens as unknown as { token: string } | null)?.token
  if (!token) throw new Error(`No check-in token for ${code}`)
  return token
}
