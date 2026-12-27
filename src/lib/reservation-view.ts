import type { Database } from "@/lib/database.types";
import type { UserRole } from "@/lib/pricing";
import { timeRangeLabel } from "@/lib/format";

export type ReservationStatus = Database["public"]["Enums"]["reservation_status"];
export type PaymentStatus = Database["public"]["Enums"]["payment_status"];

export type ReservationView = {
  id: string;
  code: string;
  status: ReservationStatus;
  bookingDate: string;
  items: { facilityName: string; location: string; label: string; start: string; end: string }[];
  totalPhp: number;
  paymentStatus: PaymentStatus;
  checkInToken: string | null;
  /** Staff's note on a decision, e.g. why a request was declined. */
  decisionNote: string | null;
  createdAt: string;
};

export type QueueItem = ReservationView & {
  userName: string;
  userRole: UserRole;
  paymentRef: string | null;
};

/** Reads a Postgres tstzrange such as ["2026-11-23 11:00:00+00","2026-11-23 13:00:00+00"). */
export function parsePeriod(range: unknown): { start: string; end: string } {
  if (typeof range !== "string") throw new Error(`Unreadable period: ${String(range)}`);
  const match = range.match(/"([^"]+)","([^"]+)"/);
  if (!match) throw new Error(`Unreadable period: ${range}`);
  const iso = (s: string) => new Date(s.replace(" ", "T").replace(/([+-]\d\d)$/, "$1:00")).toISOString();
  return { start: iso(match[1]), end: iso(match[2]) };
}

const firstStart = (r: ReservationView) => r.items.map((i) => i.start).sort()[0] ?? "";
const lastEnd = (r: ReservationView) => r.items.map((i) => i.end).sort().at(-1) ?? "";

const HOLD_MS = 48 * 3600_000;

/** When a waiting request is cancelled by itself: 48 hours after it was sent, or when it starts (expire_pending). */
export function holdUntil(r: ReservationView): string {
  return [new Date(new Date(r.createdAt).getTime() + HOLD_MS).toISOString(), firstStart(r)].sort()[0];
}

/** A booking that ended without the person doing it (only staff and the scheduler leave a note), while its time is still ahead. */
export function needsNotice(r: ReservationView, now: Date = new Date()): boolean {
  const endedByOthers = r.status === "rejected" || (r.status === "cancelled" && !!r.decisionNote);
  return endedByOthers && new Date(lastEnd(r)).getTime() > now.getTime();
}

/** One entry per court, back-to-back blocks joined: a booking of three courts must say which court and when. */
export function courtTimes(items: { facilityName: string; start: string; end: string }[]): { court: string; times: string }[] {
  const courts = new Map<string, { start: string; end: string }[]>();
  for (const { facilityName, start, end } of [...items].sort((a, b) => a.start.localeCompare(b.start))) {
    const runs = courts.get(facilityName) ?? [];
    const last = runs.at(-1);
    if (last?.end === start) last.end = end;
    else runs.push({ start, end });
    courts.set(facilityName, runs);
  }
  return [...courts]
    .map(([court, runs]) => ({ court, times: runs.map((r) => timeRangeLabel(r.start, r.end)).join(", ") }))
    .sort((a, b) => a.court.localeCompare(b.court));
}

/** Upcoming = pending, approved or being played right now. Everything else is history. */
export function splitUpcoming(list: ReservationView[], now: Date = new Date()) {
  const isUpcoming = (r: ReservationView) =>
    (r.status === "pending" || r.status === "approved" || r.status === "completed") && new Date(lastEnd(r)).getTime() > now.getTime();

  const upcoming = list.filter(isUpcoming).sort((a, b) => firstStart(a).localeCompare(firstStart(b)));
  const history = list.filter((r) => !isUpcoming(r)).sort((a, b) => firstStart(b).localeCompare(firstStart(a)));
  return { upcoming, history };
}
