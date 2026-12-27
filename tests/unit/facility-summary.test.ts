import { describe, expect, test } from 'vitest'
import { dayOver, openLabel, summarizeForCards, type AvailabilityRow, type FacilityRow } from '@/lib/facility-summary'

const fac = (slug: string, type: FacilityRow['type'], sort: number, rate: number | null, status: FacilityRow['status'] = 'available', location = 'Somewhere'): FacilityRow => ({
  id: slug,
  slug,
  name: slug === 'pickleball-1' ? 'Pickleball Court 1' : slug,
  type,
  location,
  description: '',
  capacity: null,
  rate_php: rate,
  status,
  image_path: null,
  sort,
})

const facilities = [
  fac('basketball', 'basketball', 1, 180),
  fac('volleyball', 'volleyball', 2, 150),
  fac('pickleball-1', 'pickleball', 3, 0, 'available', 'West Campus'),
  fac('pickleball-2', 'pickleball', 4, 0),
  fac('pickleball-3', 'pickleball', 5, 0),
  fac('football', 'football', 6, null, 'unavailable'),
]

const row = (slug: string, state: AvailabilityRow['state'], n = 0): AvailabilityRow => ({
  facility_id: slug,
  slug,
  block_start: `2026-11-23T${19 + n * 2}:00:00+08:00`,
  block_end: `2026-11-23T${21 + n * 2}:00:00+08:00`,
  state,
})

const rows: AvailabilityRow[] = [
  row('basketball', 'open', 0),
  row('basketball', 'held', 1),
  row('volleyball', 'booked', 0),
  row('pickleball-1', 'open', 0),
  row('pickleball-1', 'open', 1),
  row('pickleball-2', 'open', 0),
  row('pickleball-3', 'blocked', 0),
  { facility_id: 'football', slug: 'football', block_start: null, block_end: null, state: 'closed' },
]

describe('summarizeForCards', () => {
  const cards = summarizeForCards(facilities, rows)

  test('returns four cards in display order', () => {
    expect(cards.map((c) => c.group)).toEqual(['basketball', 'volleyball', 'pickleball', 'football'])
  })
  test('pickleball merges three courts and sums open slots', () => {
    const p = cards[2]
    expect(p.openToday).toBe(3)
    expect(p.location).toBe('West Campus')
    expect(p.name).toBe('Pickleball Court')
  })
  test('rate labels', () => {
    expect(cards[0].rateLabel).toBe('₱180 / 2 hrs')
    expect(cards[2].rateLabel).toBe('Free')
  })
  test('football cannot be booked', () => {
    expect(cards[3]).toMatchObject({ bookable: false, href: null, rateLabel: 'Schedule pending' })
  })
  test('bookable cards link to the booking page', () => {
    expect(cards[0]).toMatchObject({ bookable: true, href: '/booking?facility=basketball', openToday: 1 })
  })
})

describe('dayOver', () => {
  test('true once every block has started, so the page can offer the next day', () => {
    expect(dayOver([row('basketball', 'past', 0), row('basketball', 'past', 1)], ['basketball'])).toBe(true)
  })
  test('false while a block is still ahead, even if it is taken', () => {
    expect(dayOver([row('basketball', 'past', 0), row('basketball', 'booked', 1)], ['basketball'])).toBe(false)
  })
  test('looks only at the courts asked about, and a closed court is not "over"', () => {
    expect(dayOver([row('basketball', 'past', 0), row('volleyball', 'open', 1)], ['basketball'])).toBe(true)
    expect(dayOver([{ facility_id: 'football', slug: 'football', block_start: null, block_end: null, state: 'closed' }], ['football'])).toBe(false)
  })
})

describe('openLabel', () => {
  test('wording', () => {
    expect(openLabel(1, false)).toBe('1 open today')
    expect(openLabel(4, false)).toBe('4 open today')
    expect(openLabel(0, false)).toBe('Full today')
    expect(openLabel(0, true)).toBe('Done for today')
  })
})
