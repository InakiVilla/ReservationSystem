import { beforeEach, describe, expect, test, vi } from 'vitest'

const { getUser, rpc } = vi.hoisted(() => ({ getUser: vi.fn(), rpc: vi.fn() }))

vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({ auth: { getUser }, rpc }),
}))
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))

import { adminCancelReservation, createBlock, undoCheckIn, decideReservation, setPaymentVerified } from '@/app/admin/actions'
import { checkIn } from '@/app/verify/[token]/actions'
import { cancelReservation } from '@/app/passes/actions'

const SIGN_IN = { ok: false, error: 'Please sign in again.' }

beforeEach(() => {
  getUser.mockReset()
  rpc.mockReset()
  getUser.mockResolvedValue({ data: { user: null } })
})

describe('expired session', () => {
  test('decideReservation asks the admin to sign in again', async () => {
    await expect(decideReservation('r1', 'approved')).resolves.toEqual(SIGN_IN)
  })
  test('setPaymentVerified asks the admin to sign in again', async () => {
    await expect(setPaymentVerified('r1', true)).resolves.toEqual(SIGN_IN)
  })
  test('createBlock asks the admin to sign in again', async () => {
    await expect(createBlock({ facilityId: 'f1', date: '2026-11-23', blockStarts: [], reason: '' })).resolves.toEqual(SIGN_IN)
  })
  test('adminCancelReservation asks the admin to sign in again', async () => {
    await expect(adminCancelReservation('r1')).resolves.toEqual(SIGN_IN)
  })
  test('adminCancelReservation explains a booking that already started', async () => {
    getUser.mockResolvedValue({ data: { user: { id: 'admin' } } })
    rpc.mockResolvedValue({ error: { message: 'PAST: that time has already started' } })
    await expect(adminCancelReservation('r1')).resolves.toEqual({
      ok: false,
      error: "That booking has already started, so it can't be cancelled.",
    })
    expect(rpc).toHaveBeenCalledWith('cancel_reservation', { p_id: 'r1' })
  })
  test('adminCancelReservation passes the reason on, for the student to read', async () => {
    getUser.mockResolvedValue({ data: { user: { id: 'admin' } } })
    rpc.mockResolvedValue({ error: null })
    await expect(adminCancelReservation('r1', ' Court flooded ')).resolves.toEqual({ ok: true })
    expect(rpc).toHaveBeenCalledWith('cancel_reservation', { p_id: 'r1', p_note: 'Court flooded' })
  })
  test('undoCheckIn asks the admin to sign in again, then calls the database', async () => {
    await expect(undoCheckIn('r1')).resolves.toEqual(SIGN_IN)
    getUser.mockResolvedValue({ data: { user: { id: 'admin' } } })
    rpc.mockResolvedValue({ error: null })
    await expect(undoCheckIn('r1')).resolves.toEqual({ ok: true })
    expect(rpc).toHaveBeenCalledWith('undo_check_in', { p_id: 'r1' })
  })
  test('checkIn asks the admin to sign in again', async () => {
    await expect(checkIn('abc')).resolves.toEqual(SIGN_IN)
  })
  test('none of them reach the database without a session', async () => {
    await decideReservation('r1', 'approved')
    await setPaymentVerified('r1', true)
    await checkIn('abc')
    expect(rpc).not.toHaveBeenCalled()
  })
})

const row = (start: string, end: string, facility = 'f1') => ({
  facility_id: facility,
  slug: 'court',
  block_start: start,
  block_end: end,
  state: 'open',
})
const SATURDAY = [
  row('2026-11-28T09:00:00+08:00', '2026-11-28T11:00:00+08:00'),
  row('2026-11-28T11:00:00+08:00', '2026-11-28T13:00:00+08:00'),
  row('2026-11-28T15:00:00+08:00', '2026-11-28T17:00:00+08:00'),
  row('2026-11-28T09:00:00+08:00', '2026-11-28T11:00:00+08:00', 'other-court'),
]
const input = (blockStarts: string[]) => ({
  facilityId: 'f1',
  date: '2026-11-28',
  blockStarts,
  reason: '  repairs  ',
})

describe('createBlock', () => {
  beforeEach(() => {
    getUser.mockResolvedValue({ data: { user: { id: 'admin-1' } } })
    rpc.mockResolvedValueOnce({ data: SATURDAY, error: null }).mockResolvedValueOnce({ error: null })
  })

  test('sends every range in one create_blocks call and joins back-to-back blocks', async () => {
    const result = await createBlock(
      input(['2026-11-28T09:00:00+08:00', '2026-11-28T11:00:00+08:00', '2026-11-28T15:00:00+08:00']),
    )
    expect(result).toEqual({ ok: true })
    expect(rpc).toHaveBeenCalledTimes(2)
    expect(rpc).toHaveBeenNthCalledWith(1, 'get_availability', { p_date: '2026-11-28' })
    expect(rpc).toHaveBeenNthCalledWith(2, 'create_blocks', {
      p_facility_id: 'f1',
      p_ranges: [
        { start: '2026-11-28T09:00:00+08:00', end: '2026-11-28T13:00:00+08:00' },
        { start: '2026-11-28T15:00:00+08:00', end: '2026-11-28T17:00:00+08:00' },
      ],
      p_reason: 'repairs',
    })
  })

  test('ignores blocks that belong to another court', async () => {
    await createBlock(input(['2026-11-28T09:00:00+08:00']))
    const sent = rpc.mock.calls[1][1].p_ranges
    expect(sent).toEqual([{ start: '2026-11-28T09:00:00+08:00', end: '2026-11-28T11:00:00+08:00' }])
  })

  test('asks for at least one block when nothing matches, and never calls create_blocks', async () => {
    const result = await createBlock(input(['2026-11-28T20:00:00+08:00']))
    expect(result).toEqual({ ok: false, error: 'Pick at least one block.' })
    expect(rpc).toHaveBeenCalledTimes(1)
  })

  test('turns a booking conflict into a plain message', async () => {
    rpc.mockReset()
    rpc
      .mockResolvedValueOnce({ data: SATURDAY, error: null })
      .mockResolvedValueOnce({ error: { message: 'BLOCK_CONFLICT: USP-1128-001, USP-1128-002' } })
    const result = await createBlock(input(['2026-11-28T09:00:00+08:00']))
    expect(result).toEqual({
      ok: false,
      error: 'These requests overlap: USP-1128-001, USP-1128-002. Reject them first.',
    })
  })
})

describe('database error copy', () => {
  beforeEach(() => {
    getUser.mockResolvedValue({ data: { user: { id: 'u1' } } })
  })
  const fail = (message: string) => rpc.mockResolvedValue({ error: { message } })

  test('decideReservation: BAD_STATE', async () => {
    fail('BAD_STATE: only pending requests can be decided')
    await expect(decideReservation('r1', 'approved')).resolves.toEqual({
      ok: false,
      error: 'That request was already handled. The list is up to date now.',
    })
  })
  test('setPaymentVerified: NOT_ALLOWED', async () => {
    fail('NOT_ALLOWED: admin only')
    await expect(setPaymentVerified('r1', true)).resolves.toEqual({ ok: false, error: 'Only facility staff can do that.' })
  })

  test('setPaymentVerified: false calls unverify_payment', async () => {
    getUser.mockResolvedValue({ data: { user: { id: 'u1' } } })
    rpc.mockResolvedValue({ error: null })
    await expect(setPaymentVerified('r1', false)).resolves.toEqual({ ok: true })
    expect(rpc).toHaveBeenCalledWith('unverify_payment', { p_id: 'r1' })
  })
  test('checkIn: BAD_STATE shows the detail as a sentence', async () => {
    fail('BAD_STATE: this pass is not for today')
    await expect(checkIn('t')).resolves.toEqual({ ok: false, error: 'This pass is not for today.' })
  })
  test('checkIn: NOT_ALLOWED', async () => {
    fail('NOT_ALLOWED: admin only')
    await expect(checkIn('t')).resolves.toEqual({ ok: false, error: 'Only facility staff can check people in.' })
  })
  test('cancelReservation: PAST', async () => {
    fail('PAST: that time has already started')
    await expect(cancelReservation('r1')).resolves.toEqual({
      ok: false,
      error: "That time has already started, so it can't be cancelled.",
    })
  })
  test('cancelReservation: BAD_STATE', async () => {
    fail('BAD_STATE: x')
    await expect(cancelReservation('r1')).resolves.toEqual({
      ok: false,
      error: 'This request can no longer be cancelled.',
    })
  })
  test('cancelReservation: NOT_ALLOWED stays generic', async () => {
    fail('NOT_ALLOWED: not your reservation')
    await expect(cancelReservation('r1')).resolves.toEqual({ ok: false, error: 'Something went wrong. Try again.' })
  })
})
