/**
 * The address that pass QR codes point at: NEXT_PUBLIC_SITE_URL when set, else the host this request
 * came in on. Throws instead of guessing, so a bad setup fails loudly rather than printing dead QR codes.
 */
export function siteUrl(env: string | undefined, header: (name: string) => string | null): string {
  const fromEnv = env?.trim().replace(/\/+$/, '')
  if (fromEnv) return fromEnv

  const host = header('host')?.trim()
  if (!host) throw new Error('Set NEXT_PUBLIC_SITE_URL: the request has no host header to build QR links from.')
  // Proxies may send "https,http" when several hops add the header; the first value is the client's.
  const proto = header('x-forwarded-proto')?.split(',')[0].trim() === 'https' ? 'https' : 'http'
  return `${proto}://${host}`
}
