import { NextRequest } from 'next/server'
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest'

vi.mock('@supabase/ssr', () => ({ createServerClient: () => ({ auth: { getUser: async () => ({ data: { user: null } }) } }) }))

import { proxy } from '@/proxy'

const visit = (path: string, init?: { method?: string; headers?: Record<string, string> }) => proxy(new NextRequest(`http://localhost:3000${path}`, init))

describe('proxy, signed out', () => {
  // Without these two the proxy lets everything through, so the test must not depend on the shell it runs in.
  beforeAll(() => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'http://127.0.0.1:54321')
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', 'test')
  })
  afterAll(() => vi.unstubAllEnvs())

  test('a protected page goes to sign-in and remembers where the person was', async () => {
    const res = await visit('/booking?facility=basketball&date=2026-12-29')
    expect(res.headers.get('location')).toBe('http://localhost:3000/login?next=%2Fbooking%3Ffacility%3Dbasketball%26date%3D2026-12-29')
  })
  test('a form sent after the session ran out reaches its action, which can say so', async () => {
    const res = await visit('/booking', { method: 'POST', headers: { 'next-action': 'abc' } })
    expect(res.headers.get('location')).toBeNull()
  })
  test('the action header does not open a page', async () => {
    const res = await visit('/admin', { headers: { 'next-action': 'abc' } })
    expect(res.headers.get('location')).toMatch(/\/login\?next=%2Fadmin$/)
  })
})
