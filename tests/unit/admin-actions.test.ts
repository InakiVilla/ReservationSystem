import { beforeEach, describe, expect, test, vi } from 'vitest'

const { getUser, rpc } = vi.hoisted(() => ({ getUser: vi.fn(), rpc: vi.fn() }))

vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({ auth: { getUser }, rpc }),
}))
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))

import { createBlock, decideReservation, verifyPayment } from '@/app/admin/actions'
import { checkIn } from '@/app/verify/[token]/actions'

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
  test('verifyPayment asks the admin to sign in again', async () => {
    await expect(verifyPayment('r1')).resolves.toEqual(SIGN_IN)
  })
  test('createBlock asks the admin to sign in again', async () => {
    await expect(createBlock({ facilityId: 'f1', date: '2026-11-23', blockStarts: [], reason: '' })).resolves.toEqual(SIGN_IN)
  })
  test('checkIn asks the admin to sign in again', async () => {
    await expect(checkIn('abc')).resolves.toEqual(SIGN_IN)
  })
  test('none of them reach the database without a session', async () => {
    await decideReservation('r1', 'approved')
    await verifyPayment('r1')
    await checkIn('abc')
    expect(rpc).not.toHaveBeenCalled()
  })
})
