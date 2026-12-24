import { AuthApiError, AuthRetryableFetchError } from '@supabase/supabase-js'
import { expect, test, vi } from 'vitest'

const signInWithPassword = vi.fn()
vi.mock('@/lib/supabase/server', () => ({ createClient: async () => ({ auth: { signInWithPassword } }) }))

import { signIn } from '@/app/(auth)/actions'

test.each([
  ['a rejected password', new AuthApiError('Invalid login credentials', 400, 'invalid_credentials'), 'Wrong email or password.'],
  ['an unreachable database', new AuthRetryableFetchError('fetch failed', 0), 'Sign-in is down right now. Try again soon.'],
])('signIn explains %s', async (_case, error, message) => {
  signInWithPassword.mockResolvedValue({ data: {}, error })
  expect(await signIn({}, new FormData())).toEqual({ error: message })
})
