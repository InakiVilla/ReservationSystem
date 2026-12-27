import type { UserRole } from "@/lib/pricing";

const MAX_PER_COURT = 2;
const MAX_WAITING = 6;

/** What the person already holds: blocks per court on the shown day, and blocks waiting for staff on any day. */
export type HeldBlocks = { onDay: Record<string, number>; waiting: number };

/** Why one more block on this court can't be picked, or null. Mirrors create_reservation, which has the final say. */
export function limitReached(picks: Record<string, string[]>, facilityId: string, held: HeldBlocks, role: UserRole): string | null {
  const booked = held.onDay[facilityId] ?? 0;
  if (booked + (picks[facilityId]?.length ?? 0) >= MAX_PER_COURT)
    return `You can book up to 4 hours per court per day.${booked ? ` You already have ${booked} ${booked === 1 ? "block" : "blocks"} here that day.` : ""}`;

  const picked = Object.values(picks).reduce((n, p) => n + p.length, 0);
  if (role !== "admin" && held.waiting + picked >= MAX_WAITING)
    return `You can have 6 blocks waiting for staff at once${held.waiting ? `, and you have ${held.waiting} already` : ""}.`;
  return null;
}
