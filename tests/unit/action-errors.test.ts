import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import { ERROR_TEXT, friendlyError } from '@/lib/action-errors'

describe('friendlyError', () => {
  test('overlap SQLSTATE becomes the friendly race message', () => {
    expect(friendlyError({ code: '23P01' })).toBe('Someone just took that slot. Pick another time.')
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
    expect(friendlyError({ message })).toBe(expected)
  })

  test('a malformed time range from a crafted request is just outside hours', () => {
    expect(friendlyError({ code: '23514' })).toBe('That time is outside opening hours.')
    expect(
      friendlyError({ code: '23514', message: 'new row violates check constraint "reservations_payment_ref_length"' }),
    ).toBe('That text is too long.')
  })

  test('anything else is generic and never leaks the raw error', () => {
    expect(friendlyError({ code: '42P01', message: 'relation "x" does not exist' })).toBe(
      'Something went wrong. Try again.',
    )
    expect(friendlyError({})).toBe('Something went wrong. Try again.')
  })

  test('EMPTY has a message', () => {
    expect(friendlyError({ message: 'EMPTY: pick at least one block' })).toBe('Pick at least one block.')
  })

  test('an override wins', () => {
    expect(friendlyError({ message: 'PAST: x' }, { PAST: 'custom' })).toBe('custom')
  })

  test('a function message gets the detail', () => {
    expect(friendlyError({ message: 'BLOCK_CONFLICT: USP-1, USP-2' })).toBe(
      'These requests overlap: USP-1, USP-2. Reject them first.',
    )
  })
})

// Raised only by the sign-up trigger; Supabase Auth reports it, not an rpc call.
const NOT_FROM_RPC = new Set(['EMAIL_DOMAIN'])

test('every code a migration raises has a message', () => {
  const dir = join(process.cwd(), 'supabase', 'migrations')
  const sql = readdirSync(dir).map((f) => readFileSync(join(dir, f), 'utf8')).join('\n')
  const codes = new Set([...sql.matchAll(/raise exception '([A-Z_]+):/g)].map((m) => m[1]))
  const missing = [...codes].filter((c) => !NOT_FROM_RPC.has(c) && !(c in ERROR_TEXT))
  expect(missing).toEqual([])
})
