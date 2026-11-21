import { describe, expect, test } from 'vitest'
import { blocksFor, type HoursRow } from '@/lib/schedule'

const weekday: HoursRow = { weekday: 1, opens: '19:00', closes: '23:00', blockMinutes: 120 }

describe('blocksFor', () => {
  test('weekday gives two 2-hour blocks', () => {
    const b = blocksFor('2026-11-23', [weekday], new Date('2026-11-23T00:00:00Z'))
    expect(b).toHaveLength(2)
    expect(b[0].start).toBe('2026-11-23T19:00:00+08:00')
    expect(b[0].label).toBe('7:00–9:00 PM')
    expect(b[1].label).toBe('9:00–11:00 PM')
    expect(b.every((x) => !x.isPast)).toBe(true)
  })

  test('a block that already started counts as past', () => {
    const b = blocksFor('2026-11-23', [weekday], new Date('2026-11-23T13:30:00Z'))
    expect(b[0].isPast).toBe(true)
    expect(b[1].isPast).toBe(true)
  })

  test('weekend 09:00-23:00 gives seven blocks', () => {
    const sat: HoursRow = { weekday: 6, opens: '09:00', closes: '23:00', blockMinutes: 120 }
    const b = blocksFor('2026-11-28', [sat], new Date('2026-11-20T00:00:00Z'))
    expect(b).toHaveLength(7)
    expect(b[6].label).toBe('9:00–11:00 PM')
  })

  test('no row for the weekday gives no blocks', () => {
    expect(blocksFor('2026-11-24', [weekday], new Date('2026-11-20T00:00:00Z'))).toEqual([])
  })
})
