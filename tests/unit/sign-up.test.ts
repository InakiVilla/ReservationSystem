import { beforeEach, describe, expect, test, vi } from 'vitest'

const { signUpCall } = vi.hoisted(() => ({ signUpCall: vi.fn() }))
vi.mock('@/lib/supabase/server', () => ({ createClient: async () => ({ auth: { signUp: signUpCall } }) }))
vi.mock('next/headers', () => ({ headers: async () => new Headers({ host: 'localhost:3000' }) }))
vi.mock('next/navigation', () => ({ redirect: vi.fn() }))

import { signUp } from '@/app/(auth)/actions'

const form = (over: Record<string, string> = {}) => {
  const f = new FormData()
  for (const [k, v] of Object.entries({ fullName: 'Alex Santos', email: 'a@usp.edu.ph', password: 'longenough', ...over })) f.set(k, v)
  return f
}

beforeEach(() => {
  signUpCall.mockReset()
})

describe('signUp', () => {
  test('an email that already has an account says so, next to the email', async () => {
    signUpCall.mockResolvedValue({ data: {}, error: { code: 'user_already_exists', message: 'User already registered' } })
    await expect(signUp({}, form())).resolves.toEqual({ error: 'That email already has an account. Sign in, or reset your password.', field: 'email' })
  })
  test('each problem is shown next to its own field', async () => {
    await expect(signUp({}, form({ fullName: ' ' }))).resolves.toMatchObject({ field: 'fullName' })
    await expect(signUp({}, form({ email: 'nope' }))).resolves.toMatchObject({ field: 'email' })
    await expect(signUp({}, form({ password: 'abc' }))).resolves.toMatchObject({ field: 'password' })
    expect(signUpCall).not.toHaveBeenCalled()
  })
})
