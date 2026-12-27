import { describe, expect, test } from 'vitest'
import { markSeen, readSeen } from '@/lib/seen-notices'

describe('seen notices', () => {
  test('a closed notice stays closed', () => {
    const m = new Map<string, string>()
    const store = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }
    expect(readSeen(store)).toEqual([])
    markSeen(store, 'r1')
    markSeen(store, 'r2')
    expect(readSeen(store)).toEqual(['r1', 'r2'])
  })
  test('only the latest 50 are kept', () => {
    const m = new Map<string, string>()
    const store = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }
    for (let i = 0; i < 60; i++) markSeen(store, `r${i}`)
    expect(readSeen(store)).toHaveLength(50)
    expect(readSeen(store)).toContain('r59')
  })
  test('blocked or damaged storage shows every notice', () => {
    const broken = { getItem: () => { throw new Error('denied') }, setItem: () => { throw new Error('denied') } }
    expect(() => markSeen(broken, 'r1')).not.toThrow()
    expect(readSeen(broken)).toEqual([])
    expect(readSeen({ getItem: () => '{"a":1}', setItem: () => {} })).toEqual([])
  })
})
