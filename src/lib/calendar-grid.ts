import { timeRangeLabel } from "@/lib/format";
import type { AvailabilityRow, AvailabilityState, FacilityRow } from "@/lib/facility-summary";
import type { QueueItem } from "@/lib/reservation-view";

export type CalendarCell = { state: AvailabilityState; reservationCode?: string };

export type CalendarGrid = {
  columns: string[];
  /** ISO start of each column, used to prefill the block form from an open cell. */
  columnStarts: string[];
  rows: { facilityId: string; facility: string; cells: CalendarCell[] }[];
};

const ms = (iso: string) => new Date(iso).getTime();

/** Facilities by blocks for one date, with the request code on held and booked cells. */
export function buildCalendarGrid(
  facilities: FacilityRow[],
  rows: AvailabilityRow[],
  queue: QueueItem[],
): CalendarGrid {
  const timed = rows.filter((r) => r.block_start && r.block_end);
  const starts = [...new Set(timed.map((r) => ms(r.block_start!)))].sort((a, b) => a - b);
  const columnStarts = starts.map((t) => new Date(t).toISOString());
  const columns = starts.map((t) => {
    const row = timed.find((r) => ms(r.block_start!) === t)!;
    return timeRangeLabel(row.block_start!, row.block_end!);
  });

  const active = queue.filter((q) => q.status === "pending" || q.status === "approved" || q.status === "completed");

  return {
    columns,
    columnStarts,
    rows: [...facilities]
      .sort((a, b) => a.sort - b.sort)
      .map((facility) => ({
        facilityId: facility.id,
        facility: facility.name,
        cells: starts.map((t): CalendarCell => {
          const row = timed.find((r) => r.facility_id === facility.id && ms(r.block_start!) === t);
          if (!row) return { state: "closed" };
          if (row.state !== "held" && row.state !== "booked") return { state: row.state };
          const match = active.find((q) =>
            q.items.some((i) => i.facilityName === facility.name && ms(i.start) === t),
          );
          return { state: row.state, reservationCode: match?.code };
        }),
      })),
  };
}

/** Joins back-to-back blocks so an admin who closes 7-9 and 9-11 creates one 7-11 block. */
export function mergeConsecutive(blocks: { start: string; end: string }[]): { start: string; end: string }[] {
  const sorted = [...blocks].sort((a, b) => ms(a.start) - ms(b.start));
  const merged: { start: string; end: string }[] = [];
  for (const block of sorted) {
    const last = merged.at(-1);
    if (last && ms(last.end) === ms(block.start)) last.end = block.end;
    else merged.push({ ...block });
  }
  return merged;
}
