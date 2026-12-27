import { describe, expect, test } from 'vitest'
import { doorState } from '@/lib/door-state'

const TODAY = '2026-12-27'
const pass = (over: Partial<Parameters<typeof doorState>[0] & object> = {}) => ({
  status: 'approved',
  bookingDate: TODAY,
  checkedInAt: null,
  ...over,
})

describe('doorState, for staff at the door', () => {
  test('an approved pass for today is valid', () => {
    expect(doorState(pass(), TODAY, true)).toBe('valid')
  })
  test('an approved pass for a later day is not valid today', () => {
    expect(doorState(pass({ bookingDate: '2026-12-30' }), TODAY, true)).toBe('wrong-day')
  })
  test('a pass from an earlier day is not valid today', () => {
    expect(doorState(pass({ bookingDate: '2026-12-26' }), TODAY, true)).toBe('wrong-day')
  })
  test('a pass already used on an earlier day does not read as "In" today', () => {
    const used = pass({ status: 'completed', bookingDate: '2026-12-26', checkedInAt: '2026-12-26T07:00:00Z' })
    expect(doorState(used, TODAY, true)).toBe('wrong-day')
  })
  test('a pass already checked in today reads as used, so a copy of the code cannot pass for a fresh one', () => {
    expect(doorState(pass({ status: 'completed', checkedInAt: '2026-12-27T07:00:00Z' }), TODAY, true)).toBe('used')
  })
  test('a request that was never approved is invalid, whatever its day', () => {
    expect(doorState(pass({ status: 'pending', bookingDate: '2026-12-30' }), TODAY, true)).toBe('invalid')
    expect(doorState(pass({ status: 'cancelled' }), TODAY, true)).toBe('invalid')
  })
  test('an unknown QR code is invalid', () => {
    expect(doorState(null, TODAY, true)).toBe('invalid')
  })
})

describe('doorState, for someone who is neither staff nor the owner', () => {
  test('a pass they may not see is never called fake', () => {
    // The database hides other people's passes, so to this account a real one looks missing.
    expect(doorState(null, TODAY, false)).toBe('no-access')
  })
})

describe('doorState, for the person who booked', () => {
  test('their own pass never shows the staff answer, on any day', () => {
    expect(doorState(pass(), TODAY, false)).toBe('owner')
    expect(doorState(pass({ bookingDate: '2026-12-30' }), TODAY, false)).toBe('owner')
  })
  test('a used pass still shows as checked in', () => {
    const used = pass({ status: 'completed', bookingDate: '2026-12-26', checkedInAt: '2026-12-26T07:00:00Z' })
    expect(doorState(used, TODAY, false)).toBe('checked')
  })
})
