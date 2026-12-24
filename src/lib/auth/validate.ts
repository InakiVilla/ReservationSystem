export type SignupInput = { email: string; password: string; fullName: string }

/** One check per field, so the form can show each message as the person types. */
export const checkName = (name: string) =>
  !name.trim() ? 'Add your name.' : name.trim().length > 100 ? 'Keep your name under 100 characters.' : null

export function checkEmail(value: string, allowedDomain?: string): string | null {
  const email = value.trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Enter a valid email.'
  const domain = (allowedDomain ?? '').trim().toLowerCase()
  if (domain && !email.endsWith(`@${domain}`)) return `Use your school email (@${domain}).`
  return null
}

export const checkPassword = (password: string) =>
  password.length < 8 ? 'Password needs at least 8 characters.' : password.length > 72 ? 'Keep your password under 72 characters.' : null

/** Returns a message for the first problem, or null when the input is fine. */
export function validateSignup(input: SignupInput, allowedDomain?: string): string | null {
  return checkName(input.fullName) ?? checkEmail(input.email, allowedDomain) ?? checkPassword(input.password)
}

/** Only allow same-site relative paths after sign-in. */
export function safeNext(value: FormDataEntryValue | null | undefined): string {
  const next = typeof value === 'string' ? value : ''
  // A single leading slash, then no second slash or backslash (browsers read "\" as "/"),
  // and no control characters. Anything else could send the user to another site.
  return /^\/(?![/\\])[^\\\u0000-\u001f]*$/.test(next) ? next : '/'
}
