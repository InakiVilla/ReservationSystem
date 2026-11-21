import { createClient } from "@/lib/supabase/server";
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
