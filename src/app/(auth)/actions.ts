'use server'

import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { safeNext, validateSignup } from '@/lib/auth/validate'

export type AuthState = { error?: string; notice?: string }

const text = (formData: FormData, key: string) => String(formData.get(key) ?? '')

export async function signIn(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword({
    email: text(formData, 'email').trim(),
    password: text(formData, 'password'),
  })
  if (error) return { error: 'Wrong email or password.' }
  redirect(safeNext(formData.get('next')))
}

export async function signUp(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const input = {
    email: text(formData, 'email').trim(),
    password: text(formData, 'password'),
    fullName: text(formData, 'fullName').trim(),
  }
  const problem = validateSignup(input, process.env.ALLOWED_EMAIL_DOMAIN)
  if (problem) return { error: problem }

  const supabase = await createClient()
  const { data, error } = await supabase.auth.signUp({
    email: input.email,
    password: input.password,
    options: {
      data: { full_name: input.fullName },
      emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL ?? ''}/`,
    },
  })
  if (error) return { error: 'Could not create the account. Try again.' }
  if (!data.session) return { notice: 'Check your email to confirm your account, then sign in.' }
  redirect(safeNext(formData.get('next')))
}

export async function signOut() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/')
}
