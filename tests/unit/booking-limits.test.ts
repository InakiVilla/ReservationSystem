import { describe, expect, test } from 'vitest'
import { limitReached } from '@/lib/booking-limits'

const none = { onDay: {}, waiting: 0 }

describe('limitReached', () => {
  test('a second block on a court is fine, a third is not', () => {
    expect(limitReached({ f1: ['a'] }, 'f1', none, 'student')).toBeNull()
    expect(limitReached({ f1: ['a', 'b'] }, 'f1', none, 'student')).toMatch(/4 hours per court per day/)
  })
  test('blocks already booked that day count', () => {
    expect(limitReached({ f1: ['a'] }, 'f1', { onDay: { f1: 1 }, waiting: 0 }, 'student')).toMatch(/4 hours per court per day.*already have 1/)
  })
  test('another court has its own count', () => {
    expect(limitReached({ f1: ['a', 'b'] }, 'f2', none, 'student')).toBeNull()
  })
  test('six blocks may wait for staff at once, counting earlier requests', () => {
    expect(limitReached({ f1: ['a', 'b'], f2: ['a', 'b'], f3: ['a'] }, 'f3', none, 'student')).toBeNull()
    expect(limitReached({ f1: ['a'] }, 'f2', { onDay: {}, waiting: 5 }, 'student')).toMatch(/6 blocks.*5 already/)
  })
  test('the desk has no waiting limit, but keeps the per-court one', () => {
    expect(limitReached({ f1: ['a'] }, 'f2', { onDay: {}, waiting: 9 }, 'admin')).toBeNull()
    expect(limitReached({ f1: ['a', 'b'] }, 'f1', none, 'admin')).toMatch(/4 hours/)
  })
})
