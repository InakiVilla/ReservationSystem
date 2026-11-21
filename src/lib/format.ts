import { TZ } from './time'

export function formatPhp(n: number): string {
  return `₱${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

const hm = new Intl.DateTimeFormat('en-US', { timeZone: TZ, hour: 'numeric', minute: '2-digit', hour12: true })

/** '7:00–9:00 PM' from two ISO timestamps, shown in Manila time. */
export function timeRangeLabel(startIso: string, endIso: string): string {
  const [s, sp] = hm.format(new Date(startIso)).split(' ')
  const [e, ep] = hm.format(new Date(endIso)).split(' ')
  return sp === ep ? `${s}–${e} ${ep}` : `${s} ${sp}–${e} ${ep}`
}
