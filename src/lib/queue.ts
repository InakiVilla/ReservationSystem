import type { QueueItem, ReservationStatus } from "@/lib/reservation-view";

export const STATE_LABEL: Record<ReservationStatus, string> = {
  pending: "Pending",
  approved: "Approved",
  rejected: "Rejected",
  cancelled: "Cancelled",
  completed: "Checked in",
};

export const FILTERS = ["Pending", "Approved", "Checked in", "Rejected", "Cancelled", "All"] as const;
export type QueueFilter = (typeof FILTERS)[number];

const day = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "short", month: "short", day: "numeric" });
/** "Fri, Jan 8" from a calendar date. */
export const dayLabel = (iso: string) => day.format(new Date(`${iso}T00:00:00Z`));

/** The desk's list. The queue arrives newest first; requests still waiting are turned round, longest-waiting first. */
export function filterQueue(queue: QueueItem[], filter: QueueFilter, query: string): QueueItem[] {
  const q = query.trim().toLowerCase();
  const digits = q.replace(/\s/g, "");
  const rows = queue.filter((r) => {
    if (filter !== "All" && STATE_LABEL[r.status] !== filter) return false;
    if (!q) return true;
    if (r.paymentRef && r.paymentRef.toLowerCase().replace(/\s/g, "").includes(digits)) return true;
    // Whole words for the day, or "jan 2" would also find Jan 20.
    if (`${dayLabel(r.bookingDate)} `.toLowerCase().includes(`${q} `) || r.bookingDate === q) return true;
    return [r.code, r.userName, ...r.items.map((i) => i.facilityName)].some((v) => v.toLowerCase().includes(q));
  });
  return filter === "Pending" ? rows.sort((a, b) => a.createdAt.localeCompare(b.createdAt)) : rows;
}
