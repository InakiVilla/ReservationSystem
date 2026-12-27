import { describe, expect, test } from 'vitest'
import { courtTimes, holdUntil, needsNotice, parsePeriod, splitUpcoming, type ReservationView } from '@/lib/reservation-view'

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
  createdAt: '2026-11-21T00:00:00.000Z',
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
  test('a checked-in booking stays on top until its time is over', () => {
    const playing = make('E', 'completed', 14, 22)
    expect(splitUpcoming([playing], new Date('2026-11-22T15:00:00Z')).upcoming).toHaveLength(1)
    expect(splitUpcoming([playing], new Date('2026-11-22T16:00:00Z')).upcoming).toHaveLength(0)
  })
})

describe('needsNotice', () => {
  const at = (status: ReservationView['status'], decisionNote: string | null, day = 26) => ({ ...make('N', status, 11, day), decisionNote })
  test('declined, cancelled by staff and expired requests are pointed out while their time is still ahead', () => {
    expect(needsNotice(at('rejected', null), now)).toBe(true)
    expect(needsNotice(at('cancelled', 'Court closed for an event'), now)).toBe(true)
  })
  test('a booking the person cancelled needs no notice', () => {
    expect(needsNotice(at('cancelled', null), now)).toBe(false)
  })
  test('nothing is pointed out once the time has passed, or while the booking stands', () => {
    expect(needsNotice(at('rejected', 'No', 20), now)).toBe(false)
    expect(needsNotice(at('approved', 'See you'), now)).toBe(false)
  })
})

describe('holdUntil', () => {
  test('a request waits 48 hours', () => {
    expect(holdUntil({ ...make('H', 'pending', 11, 26), createdAt: '2026-11-22T05:00:00.000Z' })).toBe('2026-11-24T05:00:00.000Z')
  })
  test('or until its first block starts, if that comes sooner', () => {
    expect(holdUntil({ ...make('H', 'pending', 11, 23), createdAt: '2026-11-22T05:00:00.000Z' })).toBe('2026-11-23T11:00:00.000Z')
  })
})

describe('courtTimes', () => {
  const item = (n: number, from: number, to: number) => ({
    facilityName: `Pickleball Court ${n}`,
    location: 'West Campus',
    label: '',
    start: `2026-11-28T0${from}:00:00.000Z`,
    end: `2026-11-28T0${to}:00:00.000Z`,
  })
  test('one line per court, with back-to-back blocks joined', () => {
    expect(courtTimes([item(1, 1, 3), item(2, 1, 3), item(1, 3, 5), item(2, 7, 9)])).toEqual([
      { court: 'Pickleball Court 1', times: '9:00 AM–1:00 PM' },
      { court: 'Pickleball Court 2', times: '9:00–11:00 AM, 3:00–5:00 PM' },
    ])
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
