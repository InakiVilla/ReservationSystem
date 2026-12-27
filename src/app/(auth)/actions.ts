'use server'

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { isAuthRetryableFetchError } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { checkEmail, checkName, checkPassword, safeNext, validateSignup } from '@/lib/auth/validate'
import { siteUrl } from '@/lib/site-url'

/** `field` says which input an error belongs to; without it the form shows the error under the password. */
export type AuthState = { error?: string; notice?: string; field?: 'fullName' | 'email' | 'password' }

const text = (formData: FormData, key: string) => String(formData.get(key) ?? '')

/** Where email links send people back to: the callback trades their one-time code for a session. */
async function callbackUrl(next: string) {
  const h = await headers()
  return `${siteUrl(process.env.NEXT_PUBLIC_SITE_URL, (name) => h.get(name))}/auth/callback?next=${encodeURIComponent(next)}`
}

export async function signIn(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword({
    email: text(formData, 'email').trim(),
    password: text(formData, 'password'),
  })
  // The server didn't answer, so nothing is known about the password.
  if (isAuthRetryableFetchError(error)) return { error: 'Sign-in is down right now. Try again soon.' }
  if (error) return { error: 'Wrong email or password.' }
  redirect(safeNext(formData.get('next')))
}

export async function signUp(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const input = {
    email: text(formData, 'email').trim(),
    password: text(formData, 'password'),
    fullName: text(formData, 'fullName').trim(),
  }
  const domain = process.env.ALLOWED_EMAIL_DOMAIN
  const problem = validateSignup(input, domain)
  if (problem) return { error: problem, field: checkName(input.fullName) ? 'fullName' : checkEmail(input.email, domain) ? 'email' : 'password' }

  const supabase = await createClient()
  const { data, error } = await supabase.auth.signUp({
    email: input.email,
    password: input.password,
    options: {
      data: { full_name: input.fullName },
      emailRedirectTo: await callbackUrl(safeNext(formData.get('next'))),
    },
  })
  // Supabase only says this when email confirmation is off; with it on, the answer is the same for everyone.
  if (error?.code === 'user_already_exists' || error?.code === 'email_exists') {
    return { error: 'That email already has an account. Sign in, or reset your password.', field: 'email' }
  }
  if (error) return { error: 'Could not create the account. Try again.' }
  if (!data.session) return { notice: 'Check your email to confirm your account, then sign in. No email? You may already have an account.' }
  redirect(safeNext(formData.get('next')))
}

export async function signOut() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/')
}

/** Always the same answer, so the form cannot be used to find out who has an account. */
export async function requestPasswordReset(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = text(formData, 'email').trim()
  const problem = checkEmail(email)
  if (problem) return { error: problem }

  const supabase = await createClient()
  await supabase.auth.resetPasswordForEmail(email, { redirectTo: await callbackUrl('/reset') })
  return { notice: 'If that email has an account, a reset link is on its way. Open it in this browser.' }
}

/** Reached from the reset link, which signed the person in through /auth/callback. */
export async function updatePassword(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const password = text(formData, 'password')
  const problem = checkPassword(password)
  if (problem) return { error: problem }

  const supabase = await createClient()
  const { error } = await supabase.auth.updateUser({ password })
  if (error) {
    return { error: error.code === 'same_password' ? 'Pick a password you have not used here before.' : 'Could not change the password. Ask for a new link and try again.' }
  }
  redirect('/account?password=changed')
}
