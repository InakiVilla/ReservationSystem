import { describe, expect, test } from 'vitest'
import { checkGcashRef } from '@/lib/payment'

describe('checkGcashRef', () => {
  test('accepts a receipt number, spaces included', () => {
    expect(checkGcashRef('1234567890123')).toBeNull()
    expect(checkGcashRef(' 1234 567 890123 ')).toBeNull()
  })
  test('refuses words, short numbers and nothing at all', () => {
    for (const bad of ['lol', '123', 'GC-1234567890', '']) expect(checkGcashRef(bad)).toMatch(/GCash receipt/)
  })
})
