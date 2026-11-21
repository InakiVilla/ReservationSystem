import { describe, expect, test } from 'vitest'
import { validateSignup } from '@/lib/auth/validate'

const ok = { email: 'a@usp.edu.ph', password: 'longenough', fullName: 'Alex Santos' }

describe('validateSignup', () => {
  test('rejects an email outside the school domain', () => {
    expect(validateSignup({ ...ok, email: 'a@gmail.com' }, 'usp.edu.ph')).toBe(
      'Use your school email (@usp.edu.ph).',
    )
  })
  test('rejects a short password', () => {
    expect(validateSignup({ ...ok, password: '1234567' })).toBe('Password needs at least 8 characters.')
  })
  test('rejects a blank name', () => {
    expect(validateSignup({ ...ok, fullName: '   ' })).toBe('Add your name.')
  })
  test('accepts valid input', () => {
    expect(validateSignup(ok, 'usp.edu.ph')).toBeNull()
  })
  test('accepts any domain when none is configured', () => {
    expect(validateSignup({ ...ok, email: 'a@gmail.com' }, '')).toBeNull()
  })
})
