import { readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const dir = join(__dirname, '../../src/assets/web')

describe('web art', () => {
  it('has the four stickers and the USPF seal', () => {
    expect(readdirSync(dir).sort()).toEqual([
      'basketball-sticker.webp', 'football-sticker.webp', 'pickleball-sticker.webp',
      'uspf-seal.png', 'volleyball-sticker.webp',
    ])
  })
  it('keeps every file under 150 KB', () => {
    for (const f of readdirSync(dir)) expect(statSync(join(dir, f)).size).toBeLessThan(150 * 1024)
  })
})

describe('ball and field photos', () => {
  const balls = join(__dirname, '../../public/balls')
  const field = join(__dirname, '../../public/photos/soccer-field.jpg')
  it('has the four ball cut-outs and the four hero cut-outs', () => {
    expect(readdirSync(balls).sort()).toEqual([
      'basketball-hero.webp', 'basketball.webp', 'paddle-hero.webp',
      'pickleball-ball-hero.webp', 'pickleball.webp', 'soccer.webp', 'volleyball-hero.webp', 'volleyball.webp',
    ])
  })
  it('keeps every small ball under 120 KB and every hero cut-out under 350 KB', () => {
    for (const f of readdirSync(balls)) {
      expect(statSync(join(balls, f)).size).toBeLessThan((f.endsWith('-hero.webp') ? 350 : 120) * 1024)
    }
  })
  it('has a soccer field photo under 300 KB', () => {
    expect(statSync(field).size).toBeLessThan(300 * 1024)
  })
})
