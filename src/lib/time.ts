export const TZ = 'Asia/Manila'

export type BookingDate = {
  iso: string
  weekday: number // 0 = Sunday
  day: string // 'MON'
  date: string // '23'
  month: string // 'NOV'
  year: number
  isWeekend: boolean
  isToday: boolean
}

const DAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT']
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']

const dateFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

/** Today's calendar date in Manila as 'YYYY-MM-DD', whatever the server clock zone is. */
export function manilaToday(now: Date = new Date()): string {
  const parts = Object.fromEntries(dateFormat.formatToParts(now).map((p) => [p.type, p.value]))
  return `${parts.year}-${parts.month}-${parts.day}`
}

/** Day of week (0 = Sunday) of a 'YYYY-MM-DD' calendar date. */
export function weekdayOf(dateIso: string): number {
  const [y, m, d] = dateIso.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay()
}

export function bookingDates(now: Date = new Date(), days = 14): BookingDate[] {
  const today = manilaToday(now)
  const [y, m, d] = today.split('-').map(Number)
  return Array.from({ length: days }, (_, i) => {
    const dt = new Date(Date.UTC(y, m - 1, d + i))
    const weekday = dt.getUTCDay()
    return {
      iso: dt.toISOString().slice(0, 10),
      weekday,
      day: DAYS[weekday],
      date: String(dt.getUTCDate()),
      month: MONTHS[dt.getUTCMonth()],
      year: dt.getUTCFullYear(),
      isWeekend: weekday === 0 || weekday === 6,
      isToday: i === 0,
    }
  })
}
