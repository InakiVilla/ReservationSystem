"use client";

import { useEffect, useRef } from "react";
import { createBrowserSupabase } from "@/lib/supabase/client";
import type { Database } from "@/lib/database.types";

type Row = Database["public"]["Tables"]["reservations"]["Row"];
export type LiveEvent = { type: "INSERT" | "UPDATE" | "DELETE"; row: Partial<Row> };

let channelCount = 0;

/** Calls onEvent for every reservation change this user may see. RLS does the filtering. */
export function useLiveReservations(onEvent: (e: LiveEvent) => void) {
  const handler = useRef(onEvent);
  useEffect(() => {
    handler.current = onEvent;
  });
  useEffect(() => {
    const supabase = createBrowserSupabase();
    let channel: ReturnType<typeof supabase.channel> | null = null;
    let stopped = false;
    (async () => {
      // Without the user's token the socket joins as anon, and RLS then hides every row.
      const { data } = await supabase.auth.getSession();
      await supabase.realtime.setAuth(data.session?.access_token ?? null);
      if (stopped) return;
      channel = supabase
        // The browser client is shared, so a fixed name would collide with the channel React's dev remount is still removing.
        // Not crypto.randomUUID: it doesn't exist on plain-http LAN addresses (phone testing).
        .channel(`reservations-live-${++channelCount}`)
        .on("postgres_changes", { event: "*", schema: "public", table: "reservations" }, (p) =>
          handler.current({ type: p.eventType, row: p.new as Partial<Row> }),
        )
        .subscribe();
    })();
    return () => {
      stopped = true;
      if (channel) supabase.removeChannel(channel);
    };
  }, []);
}

/** A short two-tone ping. Browsers block sound until the page has had a click, so it may stay silent. */
export function ping() {
  try {
    const ctx = new AudioContext();
    [880, 1320].forEach((hz, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = hz;
      gain.gain.setValueAtTime(0.15, ctx.currentTime + i * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.12 + 0.25);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.12);
      osc.stop(ctx.currentTime + i * 0.12 + 0.25);
    });
    setTimeout(() => ctx.close(), 600);
  } catch {
    // No audio available; the toast still shows.
  }
}
