import { expect, test, type Locator } from '@playwright/test'

test.use({ viewport: { width: 1440, height: 900 } })

const centre = async (l: Locator) => {
  const b = (await l.boundingBox())!
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 }
}

test('balls rest in the dock, can be thrown, and come back', async ({ page }) => {
  await page.goto('/')
  const dock = page.locator('#ball-dock')
  await dock.scrollIntoViewIfNeeded()
  const balls = page.locator('.ball')
  await expect(balls).toHaveCount(4)

  const inDock = async (l: Locator) => {
    const d = (await dock.boundingBox())!
    const c = await centre(l)
    return c.x >= d.x && c.x <= d.x + d.width && c.y >= d.y && c.y <= d.y + d.height
  }
  await expect.poll(async () => (await Promise.all([0, 1, 2, 3].map((i) => inDock(balls.nth(i))))).every(Boolean), { timeout: 5000 }).toBe(true)

  const first = balls.first()
  const before = await first.evaluate((e) => (e as HTMLElement).style.transform)
  const c = await centre(first)
  await page.mouse.move(c.x, c.y)
  await page.mouse.down()
  await page.mouse.move(c.x, c.y - 300, { steps: 10 })
  await page.mouse.up()

  await expect.poll(() => first.evaluate((e) => (e as HTMLElement).style.transform), { timeout: 1000 }).not.toBe(before)
  await expect.poll(() => inDock(first), { timeout: 6000 }).toBe(true)

  const basketball = page.getByRole('button', { name: 'Toss the basketball' })
  for (let i = 0; i < 80; i++) {
    if (await basketball.evaluate((e) => e === document.activeElement)) break
    await page.keyboard.press('Tab')
  }
  const t0 = await basketball.evaluate((e) => (e as HTMLElement).style.transform)
  await page.keyboard.press('Enter')
  await expect.poll(() => basketball.evaluate((e) => (e as HTMLElement).style.transform), { timeout: 1000 }).not.toBe(t0)
})
