import { cache } from 'react'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import type { UserRole } from '@/lib/pricing'

export type SessionUser = { id: string; email: string; fullName: string; role: UserRole }

export const getUser = cache(async (): Promise<SessionUser | null> => {
  const supabase = await createClient()
  // getClaims checks the token locally; the proxy already asked the auth server on this request.
  const { data } = await supabase.auth.getClaims()
  const claims = data?.claims
  if (!claims) return null

  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, role')
    .eq('id', claims.sub)
    .single()

  return {
    id: claims.sub,
    email: typeof claims.email === 'string' ? claims.email : '',
    fullName: profile?.full_name ?? '',
    role: profile?.role ?? 'student',
  }
})

export async function requireUser(next?: string): Promise<SessionUser> {
  const user = await getUser()
  if (!user) redirect(next ? `/login?next=${encodeURIComponent(next)}` : '/login')
  return user
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser('/admin')
  if (user.role !== 'admin') redirect('/')
  return user
}
