import { describe, expect, test } from 'vitest'
import { buildCalendarGrid, mergeConsecutive } from '@/lib/calendar-grid'
import type { AvailabilityRow, FacilityRow } from '@/lib/facility-summary'
import type { QueueItem } from '@/lib/reservation-view'

const fac = (slug: string, name: string, type: FacilityRow['type'], sort: number, status: FacilityRow['status'] = 'available'): FacilityRow => ({
  id: slug, slug, name, type, location: '', description: '', capacity: null, rate_php: 0, status, image_path: null, sort,
})

const facilities = [
  fac('basketball', 'Basketball Court', 'basketball', 1),
  fac('volleyball', 'Volleyball Court', 'volleyball', 2),
  fac('pickleball-1', 'Pickleball Court 1', 'pickleball', 3),
  fac('pickleball-2', 'Pickleball Court 2', 'pickleball', 4),
  fac('pickleball-3', 'Pickleball Court 3', 'pickleball', 5),
  fac('football', 'Football Field', 'football', 6, 'unavailable'),
]

const B1 = '2026-11-30T11:00:00+00:00' // 7 PM Manila
const B2 = '2026-11-30T13:00:00+00:00' // 9 PM Manila
const E2 = '2026-11-30T15:00:00+00:00'

const rows: AvailabilityRow[] = [
  ...['basketball', 'volleyball', 'pickleball-1', 'pickleball-2', 'pickleball-3'].flatMap((slug) => [
    { facility_id: slug, slug, block_start: B1, block_end: B2, state: 'open' as const },
    { facility_id: slug, slug, block_start: B2, block_end: E2, state: 'open' as const },
  ]),
  { facility_id: 'football', slug: 'football', block_start: null, block_end: null, state: 'closed' },
]
rows[0] = { ...rows[0], state: 'held' }
rows[3] = { ...rows[3], state: 'booked' }

const queue = [
  {
    code: 'USP-1130-001',
    status: 'pending',
    items: [{ facilityName: 'Basketball Court', start: '2026-11-30T11:00:00.000Z', end: '2026-11-30T13:00:00.000Z', label: '', location: '' }],
  },
] as unknown as QueueItem[]

describe('buildCalendarGrid', () => {
  const grid = buildCalendarGrid(facilities, rows, queue)

  test('columns are the block labels', () => {
    expect(grid.columns).toEqual(['7:00–9:00 PM', '9:00–11:00 PM'])
  })
  test('one row per facility in sort order', () => {
    expect(grid.rows.map((r) => r.facility)).toEqual(facilities.map((f) => f.name))
  })
  test('a held cell carries the reservation code', () => {
    expect(grid.rows[0].cells[0]).toMatchObject({ state: 'held', reservationCode: 'USP-1130-001' })
    expect(grid.rows[0].cells[1]).toMatchObject({ state: 'open' })
  })
  test('a booked cell without a matching request has no code', () => {
    expect(grid.rows[1].cells[1].state).toBe('booked')
    expect(grid.rows[1].cells[1].reservationCode).toBeUndefined()
  })
  test('football is closed in every column', () => {
    expect(grid.rows[5].cells.map((c) => c.state)).toEqual(['closed', 'closed'])
  })
})

describe('mergeConsecutive', () => {
  test('joins back-to-back blocks into one range', () => {
    expect(
      mergeConsecutive([
        { start: B2, end: E2 },
        { start: B1, end: B2 },
      ]),
    ).toEqual([{ start: B1, end: E2 }])
  })
  test('keeps a gap as two ranges', () => {
    expect(
      mergeConsecutive([
        { start: B1, end: B2 },
        { start: '2026-11-30T15:00:00+00:00', end: '2026-11-30T17:00:00+00:00' },
      ]),
    ).toHaveLength(2)
  })
})
