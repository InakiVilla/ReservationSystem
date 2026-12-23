import type { Database } from "@/lib/database.types";
import type { UserRole } from "@/lib/pricing";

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
};

export type QueueItem = ReservationView & {
  userName: string;
  userRole: UserRole;
  paymentRef: string | null;
  createdAt: string;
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

/** Upcoming = pending or approved and not finished yet. Everything else is history. */
export function splitUpcoming(list: ReservationView[], now: Date = new Date()) {
  const isUpcoming = (r: ReservationView) =>
    (r.status === "pending" || r.status === "approved") && new Date(lastEnd(r)).getTime() > now.getTime();

  const upcoming = list.filter(isUpcoming).sort((a, b) => firstStart(a).localeCompare(firstStart(b)));
  const history = list.filter((r) => !isUpcoming(r)).sort((a, b) => firstStart(b).localeCompare(firstStart(a)));
  return { upcoming, history };
}
