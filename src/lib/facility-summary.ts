import type { Database } from "@/lib/database.types";

export type FacilityRow = Database["public"]["Tables"]["facilities"]["Row"];

export type AvailabilityState = "open" | "held" | "booked" | "blocked" | "past" | "closed";

/** One row of get_availability. Closed facilities (no hours) come back with null times. */
export type AvailabilityRow = {
  facility_id: string;
  slug: string;
  block_start: string | null;
  block_end: string | null;
  state: AvailabilityState;
};

export type FacilityGroup = "basketball" | "volleyball" | "pickleball" | "football";

export type CardSummary = {
  group: FacilityGroup;
  name: string;
  location: string;
  rateLabel: string;
  openToday: number;
  /** Every block today has started: "full" would be wrong. */
  overToday: boolean;
  bookable: boolean;
  href: string | null;
};

const GROUPS: FacilityGroup[] = ["basketball", "volleyball", "pickleball", "football"];

function rateLabel(rate: number | null): string {
  if (rate === null) return "Schedule pending";
  if (rate === 0) return "Free";
  return `₱${rate} / 2 hrs`;
}

export function summarizeForCards(facilities: FacilityRow[], rows: AvailabilityRow[]): CardSummary[] {
  return GROUPS.flatMap((group) => {
    const members = facilities.filter((f) => f.type === group).sort((a, b) => a.sort - b.sort);
    if (members.length === 0) return [];
    const first = members[0];
    const ids = new Set(members.map((m) => m.id));
    const bookable = members.some((m) => m.status === "available");

    return [
      {
        group,
        name: members.length > 1 ? first.name.replace(/ \d+$/, "") : first.name,
        location: first.location,
        rateLabel: rateLabel(first.rate_php),
        openToday: rows.filter((r) => ids.has(r.facility_id) && r.state === "open").length,
        overToday: dayOver(rows, ids),
        bookable,
        href: bookable ? `/booking?facility=${group}` : null,
      },
    ];
  });
}

/** True once every block of these courts has started. */
export function dayOver(rows: AvailabilityRow[], facilityIds: Iterable<string>): boolean {
  const ids = new Set(facilityIds);
  const blocks = rows.filter((r) => ids.has(r.facility_id) && r.block_start);
  return blocks.length > 0 && blocks.every((r) => r.state === "past");
}

export function openLabel(openToday: number, overToday: boolean): string {
  if (openToday > 0) return `${openToday} open today`;
  return overToday ? "Done for today" : "Full today";
}
