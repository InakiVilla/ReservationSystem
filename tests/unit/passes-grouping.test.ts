import { describe, expect, test } from 'vitest'
import { parsePeriod, splitUpcoming, type ReservationView } from '@/lib/reservation-view'

const make = (code: string, status: ReservationView['status'], startHour: number, day = 23): ReservationView => ({
  id: code,
  code,
  status,
  bookingDate: `2026-11-${day}`,
  items: [
    {
      facilityName: 'Basketball Court',
      location: 'Athletics Center · Level 1',
      label: '7:00–9:00 PM',
      start: `2026-11-${day}T${startHour}:00:00.000Z`,
      end: `2026-11-${day}T${startHour + 2}:00:00.000Z`,
    },
  ],
  totalPhp: 180,
  paymentStatus: 'unpaid',
  checkInToken: null,
  decisionNote: null,
})

const now = new Date('2026-11-22T00:00:00Z')

describe('splitUpcoming', () => {
  const approvedFuture = make('A', 'approved', 14, 25)
  const pendingFuture = make('B', 'pending', 12, 24)
  const approvedPast = make('C', 'approved', 10, 20)
  const rejectedFuture = make('D', 'rejected', 11, 26)
  const { upcoming, history } = splitUpcoming([approvedFuture, pendingFuture, approvedPast, rejectedFuture], now)

  test('upcoming holds pending and approved future bookings, earliest first', () => {
    expect(upcoming.map((r) => r.code)).toEqual(['B', 'A'])
  })
  test('history is everything else, newest first, and rejected is never upcoming', () => {
    expect(history.map((r) => r.code)).toEqual(['D', 'C'])
  })
})

describe('parsePeriod', () => {
  test('reads a Postgres tstzrange', () => {
    expect(parsePeriod('["2026-11-23 11:00:00+00","2026-11-23 13:00:00+00")')).toEqual({
      start: '2026-11-23T11:00:00.000Z',
      end: '2026-11-23T13:00:00.000Z',
    })
  })
  test('handles a non-UTC offset', () => {
    expect(parsePeriod('["2026-11-23 19:00:00+08","2026-11-23 21:00:00+08")').start).toBe('2026-11-23T11:00:00.000Z')
  })
})
