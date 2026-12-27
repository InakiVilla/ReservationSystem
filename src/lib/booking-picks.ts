import type { AvailabilityRow } from "@/lib/facility-summary";

/**
 * Keeps only the picks whose block is still open in the latest availability. After
 * "Someone just took that slot" the refreshed block is held, and without this it would
 * stay in the cart, disabled, and be resubmitted every time.
 */
export function openPicks(
  selections: Record<string, string[]>,
  availability: AvailabilityRow[],
): Record<string, string[]> {
  const open = new Set(
    availability
      .filter((r) => r.state === "open" && r.block_start)
      .map((r) => `${r.facility_id}|${new Date(r.block_start!).getTime()}`),
  );

  const result: Record<string, string[]> = {};
  for (const [facilityId, picks] of Object.entries(selections)) {
    const kept = picks.filter((start) => open.has(`${facilityId}|${new Date(start).getTime()}`));
    if (kept.length > 0) result[facilityId] = kept;
  }
  return result;
}

/** Picks whose block is on this day's list but no longer open, so the form can say which ones it let go. */
export function closedPicks(
  picked: Record<string, string[]>,
  availability: AvailabilityRow[],
): { facilityId: string; start: string }[] {
  const closed = new Set(
    availability
      .filter((r) => r.state !== "open" && r.block_start)
      .map((r) => `${r.facility_id}|${new Date(r.block_start!).getTime()}`),
  );
  return Object.entries(picked).flatMap(([facilityId, picks]) =>
    picks.filter((start) => closed.has(`${facilityId}|${new Date(start).getTime()}`)).map((start) => ({ facilityId, start })),
  );
}
