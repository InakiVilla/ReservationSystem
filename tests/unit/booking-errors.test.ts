import { describe, expect, test } from 'vitest'
import { mapBookingError } from '@/lib/booking-errors'

describe('mapBookingError', () => {
  test('overlap SQLSTATE becomes the friendly race message', () => {
    expect(mapBookingError({ code: '23P01' })).toBe('Someone just took that slot. Pick another time.')
  })

  test.each([
    ['FACILITY_UNAVAILABLE: x', 'This facility is not taking bookings yet.'],
    ['OUTSIDE_HOURS: x', 'That time is outside opening hours.'],
    ['OUT_OF_WINDOW: x', 'You can book up to 14 days ahead.'],
    ['PAST: x', 'That time has already started.'],
    ['LIMIT_EXCEEDED: x', 'You can book up to 4 hours per court per day.'],
    ['BLOCKED: x', 'That court is closed for maintenance then.'],
    ['NOT_SIGNED_IN: x', 'Please sign in again.'],
    ['TOO_MANY_PENDING: x', 'You have 6 blocks waiting for a decision. Wait before booking more.'],
  ])('%s', (message, expected) => {
    expect(mapBookingError({ message })).toBe(expected)
  })

  test('a malformed time range from a crafted request is just outside hours', () => {
    expect(mapBookingError({ code: '23514' })).toBe('That time is outside opening hours.')
  })

  test('anything else is generic and never leaks the raw error', () => {
    expect(mapBookingError({ code: '42P01', message: 'relation "x" does not exist' })).toBe(
      'Something went wrong. Try again.',
    )
    expect(mapBookingError({})).toBe('Something went wrong. Try again.')
  })
})
