import { test, expect, type Page } from '@playwright/test'
import { login, USERS } from './helpers'

test.use({ viewport: { width: 1440, height: 900 } })

/** Walks every visible text element and returns readability violations. */
async function violations(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const out: string[] = []
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT)
    let node = walker.currentNode as Element | null
    while (node) {
      const el = node as HTMLElement
      node = walker.nextNode() as Element | null
      if (el.closest('svg, [aria-hidden="true"]')) continue
      if (!el.checkVisibility()) continue
      const own = Array.from(el.childNodes)
        .filter((n) => n.nodeType === Node.TEXT_NODE)
        .map((n) => n.textContent ?? '')
        .join('')
        .trim()
      if (!own) continue
      const cs = getComputedStyle(el)
      const size = parseFloat(cs.fontSize)
      const mono = cs.fontFamily.includes('Space Mono')
      const tag = el.tagName.toLowerCase()
      const label = `${tag}.${el.className} "${own.slice(0, 30)}" ${size}px`
      if (size < 14) out.push(`small: ${label}`)
      if (tag === 'p' && !mono && size < 16) out.push(`p<16: ${label}`)
      const letters = own.replace(/[^A-Za-z]/g, '')
      const shouty = cs.textTransform === 'uppercase' || (letters.length >= 6 && own === own.toUpperCase())
      if (shouty && !el.closest('h1') && !mono && !/^USP-\d/.test(own)) out.push(`upper: ${label}`)
      if (size < 24 && parseFloat(cs.letterSpacing || '0') / size > 0.02) out.push(`tracking: ${label} ${cs.letterSpacing}`)
    }
    return out
  })
}

test('home is readable', async ({ page }) => {
  await page.goto('/')
  await page.waitForLoadState('networkidle')
  expect(await violations(page)).toEqual([])
})

test('login is readable', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const page = await context.newPage()
  await page.goto('/login')
  await page.waitForLoadState('networkidle')
  expect(await violations(page)).toEqual([])
  await context.close()
})

test('booking and passes are readable', async ({ page }) => {
  await login(page, USERS.student)
  await page.goto('/booking')
  await page.waitForLoadState('networkidle')
  expect(await violations(page)).toEqual([])
  await page.goto('/passes')
  await page.waitForLoadState('networkidle')
  expect(await violations(page)).toEqual([])
})
