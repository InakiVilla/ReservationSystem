import { describe, expect, test } from 'vitest'
import { priceQuote, ROLE_DISCOUNT } from '@/lib/pricing'
import { formatPhp } from '@/lib/format'

const two = [{ ratePhp: 180 }, { ratePhp: 180 }]

describe('priceQuote', () => {
  test('student pays full price', () => {
    expect(priceQuote(two, 'student')).toEqual({ subtotal: 360, discount: 0, total: 360 })
  })
  test('staff gets 20% off', () => {
    expect(priceQuote(two, 'staff')).toEqual({ subtotal: 360, discount: 72, total: 288 })
  })
  test('board pays nothing', () => {
    expect(priceQuote(two, 'board').total).toBe(0)
  })
  test('null rate counts as 0', () => {
    expect(priceQuote([{ ratePhp: null }], 'student')).toEqual({ subtotal: 0, discount: 0, total: 0 })
  })
  test('role discount table', () => {
    expect(ROLE_DISCOUNT).toEqual({ student: 0, staff: 0.2, board: 1, admin: 1 })
  })
  test('formatPhp', () => {
    expect(formatPhp(288)).toBe('₱288.00')
  })
})
