export const TZ = 'Asia/Manila'

export type BookingDate = {
  iso: string
  weekday: number // 0 = Sunday
  day: string // 'Mon'
  date: string // '23'
  month: string // 'Nov'
  year: number
  isWeekend: boolean
  isToday: boolean
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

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
