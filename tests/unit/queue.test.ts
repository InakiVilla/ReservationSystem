import { describe, expect, test } from 'vitest'
import { filterQueue } from '@/lib/queue'
import type { QueueItem } from '@/lib/reservation-view'

const item = (code: string, status: QueueItem['status'], createdAt: string, over: Partial<QueueItem> = {}): QueueItem => ({
  id: code,
  code,
  status,
  bookingDate: '2027-01-08',
  items: [{ facilityName: 'Basketball Court', location: '', label: '', start: '2027-01-08T11:00:00Z', end: '2027-01-08T13:00:00Z' }],
  totalPhp: 180,
  paymentStatus: 'submitted',
  checkInToken: null,
  decisionNote: null,
  userName: 'Liza Cruz',
  userRole: 'student',
  paymentRef: null,
  createdAt,
  ...over,
})

// The database sends the newest first.
const queue = [
  item('C', 'pending', '2026-12-27T05:00:00Z', { paymentRef: '1234567890123' }),
  item('B', 'approved', '2026-12-27T04:00:00Z', { userName: 'Marco Uy' }),
  item('A', 'pending', '2026-12-26T05:00:00Z', { bookingDate: '2027-01-02' }),
  item('X', 'cancelled', '2026-12-25T05:00:00Z'),
  item('Y', 'completed', '2026-12-24T05:00:00Z'),
]
const codes = (filter: Parameters<typeof filterQueue>[1], q = '') => filterQueue(queue, filter, q).map((r) => r.code)

describe('filterQueue', () => {
  test('waiting requests come longest-waiting first', () => {
    expect(codes('Pending')).toEqual(['A', 'C'])
  })
  test('every other view keeps the newest first', () => {
    expect(codes('All')).toEqual(['C', 'B', 'A', 'X', 'Y'])
  })
  test('cancelled and checked-in bookings have their own view', () => {
    expect(codes('Cancelled')).toEqual(['X'])
    expect(codes('Checked in')).toEqual(['Y'])
  })
  test('search finds a name, a code, a court, a day and a GCash reference', () => {
    expect(codes('All', 'marco')).toEqual(['B'])
    expect(codes('All', 'jan 2')).toEqual(['A'])
    expect(codes('All', '2027-01-02')).toEqual(['A'])
    expect(codes('All', '1234 567 890123')).toEqual(['C'])
    expect(codes('All', 'basketball')).toHaveLength(5)
    expect(codes('All', 'nobody')).toEqual([])
  })
})
