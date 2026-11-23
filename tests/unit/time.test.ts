import { describe, expect, test } from 'vitest'
import { bookingDates, manilaToday } from '@/lib/time'

describe('manila time', () => {
  test('manilaToday rolls over at Manila midnight on a UTC server', () => {
    expect(manilaToday(new Date('2026-11-21T16:30:00Z'))).toBe('2026-11-22')
  })

  test('bookingDates returns 14 days starting today', () => {
    const d = bookingDates(new Date('2026-11-21T02:00:00Z'))
    expect(d).toHaveLength(14)
    expect(d[0]).toMatchObject({ iso: '2026-11-21', day: 'Sat', isWeekend: true, isToday: true })
    expect(d[2]).toMatchObject({ iso: '2026-11-23', day: 'Mon', isWeekend: false })
  })
})
