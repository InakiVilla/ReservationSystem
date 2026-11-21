import { describe, expect, it } from 'vitest'
import { createBallWorld, drag, grab, isAtRest, positions, release, resize, step, syncDock, toss, type BallWorld } from '@/lib/ball-world'

const base = { width: 1200, height: 800, dockTop: 600, dockHeight: 220, radius: 44, count: 4 }
const settle = (w: BallWorld) => {
  for (let i = 0; i < 600; i++) step(w, 16)
}

describe('ball world', () => {
  it('balls settle in the dock', () => {
    const w = createBallWorld(base)
    settle(w)
    for (const p of positions(w)) {
      expect(p.y).toBeGreaterThanOrEqual(600)
      expect(p.y).toBeLessThanOrEqual(820)
    }
    expect(isAtRest(w)).toBe(true)
  })

  it('syncDock moves resting balls with the dock', () => {
    const w = createBallWorld(base)
    settle(w)
    const before = positions(w).map((p) => p.y)
    syncDock(w, 500)
    positions(w).forEach((p, i) => expect(p.y).toBeCloseTo(before[i] - 100, 0))
    for (let i = 0; i < 120; i++) step(w, 16)
    for (const p of positions(w)) {
      expect(p.y).toBeGreaterThanOrEqual(500)
      expect(p.y).toBeLessThanOrEqual(720)
    }
  })

  it('a toss stays between the walls', () => {
    const w = createBallWorld(base)
    settle(w)
    toss(w, 0, 40, -30)
    for (let i = 0; i < 300; i++) {
      step(w, 16)
      for (const p of positions(w)) {
        expect(p.x).toBeGreaterThanOrEqual(44 - 1)
        expect(p.x).toBeLessThanOrEqual(1200 - 44 + 1)
      }
    }
  })

  it('resize pulls balls back inside', () => {
    const w = createBallWorld(base)
    settle(w)
    resize(w, 500, 800, 600)
    for (let i = 0; i < 60; i++) step(w, 16)
    for (const p of positions(w)) expect(p.x).toBeLessThanOrEqual(500 - 44 + 1)
  })

  it('grab and drag move a ball toward the pointer', () => {
    const w = createBallWorld(base)
    settle(w)
    const { x: x0, y: y0 } = positions(w)[0]
    grab(w, 0, x0, y0)
    drag(w, x0, y0 - 300)
    for (let i = 0; i < 60; i++) step(w, 16)
    expect(positions(w)[0].y).toBeLessThan(y0 - 150)
    release(w)
    settle(w)
    expect(isAtRest(w)).toBe(true)
    const y = positions(w)[0].y
    expect(y).toBeGreaterThanOrEqual(600)
    expect(y).toBeLessThanOrEqual(820)
  })

  it('is not at rest before landing', () => {
    expect(isAtRest(createBallWorld(base))).toBe(false)
  })
})
