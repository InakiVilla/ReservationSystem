import { beforeEach, describe, expect, test, vi } from 'vitest'

const { getUser, rpc, revalidatePath } = vi.hoisted(() => ({
  getUser: vi.fn(),
  rpc: vi.fn(),
  revalidatePath: vi.fn(),
}))

vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({ auth: { getUser }, rpc }),
}))
vi.mock('next/cache', () => ({ revalidatePath }))

import { submitReservation } from '@/app/booking/actions'

const input = {
  bookingDate: '2026-11-23',
  items: [{ facilityId: 'f1', start: '2026-11-23T19:00:00+08:00', end: '2026-11-23T21:00:00+08:00' }],
}

beforeEach(() => {
  getUser.mockReset()
  rpc.mockReset()
  revalidatePath.mockReset()
})

describe('submitReservation', () => {
  test('no session returns a sign-in message instead of throwing', async () => {
    getUser.mockResolvedValue({ data: { user: null } })
    await expect(submitReservation(input)).resolves.toEqual({ ok: false, error: 'Please sign in again.' })
    expect(rpc).not.toHaveBeenCalled()
  })

  test('an overlap from Postgres becomes the friendly message', async () => {
    getUser.mockResolvedValue({ data: { user: { id: 'u1' } } })
    rpc.mockResolvedValue({ data: null, error: { code: '23P01', message: 'conflicting key value violates exclusion constraint' } })
    await expect(submitReservation(input)).resolves.toEqual({
      ok: false,
      error: 'Someone just took that slot. Pick another time.',
    })
  })

  test('success returns the code and total, and sends no price', async () => {
    getUser.mockResolvedValue({ data: { user: { id: 'u1' } } })
    rpc.mockResolvedValue({ data: [{ id: 'r1', code: 'USP-1130-001', total_php: 180 }], error: null })
    await expect(submitReservation({ ...input, paymentRef: ' GC-123 ' })).resolves.toEqual({
      ok: true,
      code: 'USP-1130-001',
      total: 180,
    })
    expect(rpc).toHaveBeenCalledWith('create_reservation', {
      p_booking_date: '2026-11-23',
      p_items: [{ facility_id: 'f1', start: '2026-11-23T19:00:00+08:00', end: '2026-11-23T21:00:00+08:00' }],
      p_payment_ref: 'GC-123',
    })
    expect(revalidatePath).toHaveBeenCalledWith('/booking')
    expect(revalidatePath).toHaveBeenCalledWith('/passes')
  })
})
