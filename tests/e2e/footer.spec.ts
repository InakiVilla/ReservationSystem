import { expect, test } from '@playwright/test'

for (const width of [375, 768, 1280, 1920]) {
  test(`the footer name runs the full width and nothing spills over at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.goto('/credits')
    const footer = page.locator('footer')
    await expect(footer.getByRole('link', { name: 'Find a court' })).toHaveAttribute('href', '/#courts')

    const spans = await footer.locator('.foot-name').evaluate((name) => {
      const style = getComputedStyle(name)
      const box = name.getBoundingClientRect()
      const room = box.width - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
      // Letters that share a line, measured edge to edge.
      const lines = new Map<number, DOMRect[]>()
      for (const letter of name.querySelectorAll('i')) {
        const r = letter.getBoundingClientRect()
        const y = Math.round(r.bottom)
        lines.set(y, [...(lines.get(y) ?? []), r])
      }
      return [...lines.values()].map((l) => (l.at(-1)!.right - l[0].left) / room)
    })
    for (const share of spans) {
      expect(share).toBeGreaterThan(0.96)
      expect(share).toBeLessThanOrEqual(1.001)
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  })
}

const offset = (el: Element) => {
  const { translate, rotate } = getComputedStyle(el.querySelector('i')!)
  return `${translate} ${rotate}`
}

test('the letters break apart under the pointer and come back', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/credits')
  const letters = page.locator('.foot-name__letter')
  await letters.nth(6).scrollIntoViewIfNeeded()
  const still = await letters.nth(6).evaluate(offset)

  await letters.nth(6).hover()
  await expect.poll(() => letters.nth(6).evaluate(offset)).not.toBe(still)
  await expect.poll(() => letters.nth(5).evaluate(offset)).not.toBe(still) // the neighbours make room
  await expect.poll(() => letters.nth(7).evaluate(offset)).not.toBe(still)

  await page.mouse.move(5, 5)
  await expect.poll(() => letters.nth(6).evaluate(offset)).toBe(still)
})

test.describe('with reduced motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } })

  test('the letters stay put', async ({ page }) => {
    await page.goto('/credits')
    const letter = page.locator('.foot-name__letter').nth(6)
    await letter.scrollIntoViewIfNeeded()
    const still = await letter.evaluate(offset)
    await letter.hover()
    await page.waitForTimeout(300)
    expect(await letter.evaluate(offset)).toBe(still)
  })
})
