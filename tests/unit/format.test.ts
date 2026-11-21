import { expect, test } from 'vitest'
import { timeRangeLabel } from '@/lib/format'

test('timeRangeLabel shows Manila time', () => {
  expect(timeRangeLabel('2026-11-23T19:00:00+08:00', '2026-11-23T21:00:00+08:00')).toBe('7:00–9:00 PM')
  expect(timeRangeLabel('2026-11-23T11:00:00+08:00', '2026-11-23T13:00:00+08:00')).toBe('11:00 AM–1:00 PM')
})
