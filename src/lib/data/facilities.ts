import { createClient } from "@/lib/supabase/server";
import { parsePeriod } from "@/lib/reservation-view";
import type { AvailabilityRow, FacilityRow } from "@/lib/facility-summary";

export type { AvailabilityRow, FacilityRow } from "@/lib/facility-summary";
export { summarizeForCards } from "@/lib/facility-summary";

export async function listFacilities(): Promise<FacilityRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("facilities").select("*").order("sort");
  if (error) throw new Error(`Could not load facilities: ${error.message}`);
  return data;
}

export async function getAvailability(dateIso: string): Promise<AvailabilityRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_availability", { p_date: dateIso });
  if (error) throw new Error(`Could not load availability: ${error.message}`);
  return data as AvailabilityRow[];
}

export type BlockView = { id: string; facilityName: string; start: string; end: string; reason: string };

/** Maintenance blocks that have not ended yet, soonest first. RLS lets signed-in users read them. */
export async function listUpcomingBlocks(): Promise<BlockView[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("facility_blocks").select("id, period, reason, facilities ( name )");
  if (error) throw new Error(`Could not load blocks: ${error.message}`);
  const now = Date.now();
  return data
    .map((b) => ({ id: b.id, facilityName: b.facilities.name, reason: b.reason, ...parsePeriod(b.period) }))
    .filter((b) => new Date(b.end).getTime() > now)
    .sort((a, b) => a.start.localeCompare(b.start));
}
