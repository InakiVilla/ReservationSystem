import { describe, expect, test } from 'vitest'
import { calendarEvents, googleCalendarUrl, icsFile } from '@/lib/calendar'

const block = (facilityName: string, from: number, to: number) => ({
  facilityName,
  location: 'Athletics Center · Level 1, North; East',
  label: '',
  start: `2026-11-23T${String(from).padStart(2, '0')}:00:00.000Z`,
  end: `2026-11-23T${String(to).padStart(2, '0')}:00:00.000Z`,
})
const hours = (items: ReturnType<typeof block>[]) => calendarEvents(items).map((e) => [e.title, e.start.slice(11, 13), e.end.slice(11, 13)])

describe('calendarEvents', () => {
  test('joins back-to-back blocks on one court and keeps gaps and other courts apart', () => {
    expect(hours([block('A', 1, 3), block('A', 3, 5)])).toEqual([['A', '01', '05']])
    expect(hours([block('A', 1, 3), block('A', 7, 9)])).toEqual([['A', '01', '03'], ['A', '07', '09']])
    expect(hours([block('A', 1, 3), block('B', 1, 3), block('A', 3, 5)])).toEqual([['A', '01', '05'], ['B', '01', '03']])
  })
})

test('icsFile writes UTC times, escaped text, a reminder and CRLF line ends', () => {
  const ics = icsFile('USP-2611-001', calendarEvents([block('Basketball Court', 11, 13)]), 'https://x.test/passes', new Date('2026-11-20T00:00:00Z'))
  expect(ics.split('\r\n')).toEqual(expect.arrayContaining([
    'DTSTAMP:20261120T000000Z',
    'DTSTART:20261123T110000Z',
    'DTEND:20261123T130000Z',
    'LOCATION:Athletics Center · Level 1\\, North\\; East',
    'TRIGGER:-PT1H',
    'URL:https://x.test/passes',
  ]))
  expect(ics.replace(/\r\n/g, '')).not.toContain('\n')
})

test('googleCalendarUrl fills in the event', () => {
  const q = new URL(googleCalendarUrl('USP-2611-001', calendarEvents([block('Basketball Court', 11, 13)])[0], 'https://x.test/passes')).searchParams
  expect(q.get('dates')).toBe('20261123T110000Z/20261123T130000Z')
  expect(q.get('text')).toBe('Basketball Court')
  expect(q.get('details')).toContain('USP-2611-001')
})
