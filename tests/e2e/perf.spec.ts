import { test } from '@playwright/test'

// Run against a production build: PERF_URL=http://localhost:3100 npx playwright test tests/e2e/perf.spec.ts
test.skip(!process.env.PERF_URL, 'Set PERF_URL to a production server to measure.')
// Hardware GPU, not SwiftShader: software WebGL turns every sticker frame into a long task and says nothing about real devices.
test.use({
  baseURL: process.env.PERF_URL,
  viewport: { width: 1440, height: 900 },
  launchOptions: { args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] },
})

test('hero main-thread blocking time', async ({ page }) => {
  await page.addInitScript(() => {
    ;(window as unknown as { __long: number[] }).__long = []
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) (window as unknown as { __long: number[] }).__long.push(e.duration)
    }).observe({ type: 'longtask', buffered: true })
  })
  await page.goto('/')
  await page.waitForTimeout(4000)
  const long = await page.evaluate(() => (window as unknown as { __long: number[] }).__long)
  const blocking = long.reduce((sum, d) => sum + Math.max(0, d - 50), 0)
  console.log('blocking', blocking)
  if (process.env.PERF_MAX && !(blocking < Number(process.env.PERF_MAX))) throw new Error(`blocking ${blocking} >= ${process.env.PERF_MAX}`)
})
