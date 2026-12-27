import { describe, expect, test } from 'vitest'
import { closedPicks, openPicks } from '@/lib/booking-picks'
import type { AvailabilityRow } from '@/lib/facility-summary'

const row = (facility: string, start: string, state: AvailabilityRow['state']): AvailabilityRow => ({
  facility_id: facility,
  slug: facility,
  block_start: start,
  block_end: start,
  state,
})

describe('openPicks', () => {
  const rows = [
    row('bb', '2026-11-23T11:00:00+00:00', 'held'),
    row('bb', '2026-11-23T13:00:00+00:00', 'open'),
    row('pb1', '2026-11-23T11:00:00+00:00', 'open'),
  ]

  test('drops a pick that someone else took since it was chosen', () => {
    expect(openPicks({ bb: ['2026-11-23T11:00:00Z', '2026-11-23T13:00:00Z'] }, rows)).toEqual({
      bb: ['2026-11-23T13:00:00Z'],
    })
  })
  test('drops a facility with nothing left and picks that no longer exist', () => {
    expect(openPicks({ bb: ['2026-11-23T11:00:00Z'], pb1: ['2026-11-24T11:00:00Z'] }, rows)).toEqual({})
  })
  test('keeps picks that are still open, whatever timestamp spelling is used', () => {
    expect(openPicks({ pb1: ['2026-11-23T11:00:00.000Z'] }, rows)).toEqual({ pb1: ['2026-11-23T11:00:00.000Z'] })
  })
})

describe('closedPicks', () => {
  const rows = [
    row('bb', '2026-11-23T11:00:00+00:00', 'held'),
    row('bb', '2026-11-23T13:00:00+00:00', 'open'),
    row('pb1', '2026-11-23T11:00:00+00:00', 'booked'),
  ]

  test('lists each pick whose block is no longer open', () => {
    expect(closedPicks({ bb: ['2026-11-23T11:00:00Z', '2026-11-23T13:00:00Z'], pb1: ['2026-11-23T11:00:00Z'] }, rows)).toEqual([
      { facilityId: 'bb', start: '2026-11-23T11:00:00Z' },
      { facilityId: 'pb1', start: '2026-11-23T11:00:00Z' },
    ])
  })
  test('says nothing about picks for a day these rows do not cover', () => {
    expect(closedPicks({ bb: ['2026-11-24T11:00:00Z'] }, rows)).toEqual([])
  })
})
