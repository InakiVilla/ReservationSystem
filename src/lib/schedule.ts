import { weekdayOf } from './time'

export type HoursRow = { weekday: number; opens: string; closes: string; blockMinutes: number }
export type Block = { start: string; end: string; label: string; isPast: boolean }

const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

const clock = (mins: number) => {
  const h24 = Math.floor(mins / 60) % 24
  const m = mins % 60
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12
  return { text: `${h12}:${String(m).padStart(2, '0')}`, pm: h24 >= 12 }
}

const iso = (dateIso: string, mins: number) => {
  const h = Math.floor(mins / 60)
  const m = mins % 60
  // Manila has no DST, so the offset is always +08:00.
  return `${dateIso}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00+08:00`
}

function label(startMin: number, endMin: number) {
  const s = clock(startMin)
  const e = clock(endMin)
  const meridiem = (x: { pm: boolean }) => (x.pm ? 'PM' : 'AM')
  return s.pm === e.pm
    ? `${s.text}–${e.text} ${meridiem(e)}`
    : `${s.text} ${meridiem(s)}–${e.text} ${meridiem(e)}`
}

export function blocksFor(dateIso: string, hours: HoursRow[], now: Date = new Date()): Block[] {
  const row = hours.find((h) => h.weekday === weekdayOf(dateIso))
  if (!row) return []
  const blocks: Block[] = []
  const closes = toMinutes(row.closes)
  for (let s = toMinutes(row.opens); s + row.blockMinutes <= closes; s += row.blockMinutes) {
    const start = iso(dateIso, s)
    blocks.push({
      start,
      end: iso(dateIso, s + row.blockMinutes),
      label: label(s, s + row.blockMinutes),
      isPast: now.getTime() >= new Date(start).getTime(),
    })
  }
  return blocks
}
