import { describe, expect, test } from 'vitest'
import { readDraft, saveDraft } from '@/lib/booking-draft'

const memory = () => {
  const m = new Map<string, string>()
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }
}
const page = { userId: 'u1', group: 'basketball', date: '2026-12-29' }

describe('booking draft', () => {
  test('picks come back on the same court page and day', () => {
    const s = memory()
    saveDraft(s, page, { f1: ['2026-12-29T11:00:00Z'] })
    expect(readDraft(s, page)).toEqual({ f1: ['2026-12-29T11:00:00Z'] })
  })
  test('another day, court or person starts empty', () => {
    const s = memory()
    saveDraft(s, page, { f1: ['x'] })
    expect(readDraft(s, { ...page, date: '2026-12-30' })).toEqual({})
    expect(readDraft(s, { ...page, group: 'volleyball' })).toEqual({})
    expect(readDraft(s, { ...page, userId: 'u2' })).toEqual({})
  })
  test('saving nothing forgets the picks', () => {
    const s = memory()
    saveDraft(s, page, { f1: ['x'] })
    saveDraft(s, page, { f1: [] })
    expect(readDraft(s, page)).toEqual({})
  })
  test('blocked or damaged storage never breaks the page', () => {
    const broken = { getItem: () => { throw new Error('denied') }, setItem: () => { throw new Error('denied') }, removeItem: () => { throw new Error('denied') } }
    expect(() => saveDraft(broken, page, { f1: ['x'] })).not.toThrow()
    expect(readDraft(broken, page)).toEqual({})
    const junk = memory()
    junk.setItem('usp-booking-draft', '{"userId":"u1","group":"basketball","date":"2026-12-29","picked":7}')
    expect(readDraft(junk, page)).toEqual({})
  })
})
