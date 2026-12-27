"use client";

import { useEffect, useEffectEvent, useState } from "react";
import type { AvailabilityRow } from "@/lib/facility-summary";
import { createBrowserSupabase } from "@/lib/supabase/client";

const EVERY_MS = 10_000;

/**
 * The page's availability, asked for again every few seconds while the page is on screen. Realtime can't do
 * this: RLS hides other people's reservations, so their bookings never reach this browser as events.
 * A failed check keeps the last answer; the database still has the final say when the request is sent.
 */
export function useLiveAvailability(
  initial: AvailabilityRow[],
  dateIso: string,
  paused: boolean,
  onCheck: (before: AvailabilityRow[], after: AvailabilityRow[]) => void,
): AvailabilityRow[] {
  // Tied to the server rows it was asked under, so newer server rows (a new day, a sent request) always win.
  const [latest, setLatest] = useState<{ under: AvailabilityRow[]; rows: AvailabilityRow[] } | null>(null);
  const current = latest?.under === initial ? latest.rows : initial;
  const show = useEffectEvent((rows: AvailabilityRow[]) => {
    onCheck(current, rows);
    setLatest({ under: initial, rows });
  });

  useEffect(() => {
    if (paused) return;
    let stopped = false;
    const check = async () => {
      if (document.visibilityState !== "visible") return;
      const { data } = await createBrowserSupabase().rpc("get_availability", { p_date: dateIso });
      if (data && !stopped) show(data as AvailabilityRow[]);
    };
    const timer = setInterval(check, EVERY_MS);
    document.addEventListener("visibilitychange", check);
    return () => {
      stopped = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [initial, dateIso, paused]);

  return current;
}
