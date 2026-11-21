import { describe, expect, test } from 'vitest'
import { siteUrl } from '@/lib/site-url'

const headers = (h: Record<string, string>) => (name: string) => h[name] ?? null

describe('siteUrl', () => {
  test('the environment variable wins, without a trailing slash', () => {
    expect(siteUrl('https://courts.example.edu/', headers({ host: 'other' }))).toBe('https://courts.example.edu')
  })

  test('falls back to the request host', () => {
    expect(siteUrl(undefined, headers({ host: 'localhost:3000' }))).toBe('http://localhost:3000')
    expect(siteUrl('  ', headers({ host: 'courts.example.edu', 'x-forwarded-proto': 'https' }))).toBe(
      'https://courts.example.edu',
    )
  })

  test('uses the first value of a comma-separated forwarded protocol', () => {
    expect(siteUrl(undefined, headers({ host: 'a.test', 'x-forwarded-proto': 'https,http' }))).toBe('https://a.test')
  })

  test('only ever produces http or https', () => {
    expect(siteUrl(undefined, headers({ host: 'a.test', 'x-forwarded-proto': 'javascript' }))).toBe('http://a.test')
  })

  test('throws when there is nothing to build from', () => {
    expect(() => siteUrl(undefined, headers({}))).toThrow('NEXT_PUBLIC_SITE_URL')
  })
})
