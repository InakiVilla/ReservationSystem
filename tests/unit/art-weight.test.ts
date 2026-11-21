import { readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const dir = join(__dirname, '../../src/assets/web')

describe('web art', () => {
  it('has the four stickers and the logo', () => {
    expect(readdirSync(dir).sort()).toEqual([
      'basketball-sticker.webp', 'football-sticker.webp', 'logo.webp',
      'pickleball-sticker.webp', 'volleyball-sticker.webp',
    ])
  })
  it('keeps every file under 150 KB', () => {
    for (const f of readdirSync(dir)) expect(statSync(join(dir, f)).size).toBeLessThan(150 * 1024)
  })
})
