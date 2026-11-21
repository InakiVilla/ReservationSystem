"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function cancelReservation(id: string): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Please sign in again." };

  const { error } = await supabase.rpc("cancel_reservation", { p_id: id });
  if (error) {
    const message = error.message.startsWith("PAST")
      ? "That time has already started, so it can't be cancelled."
      : error.message.startsWith("BAD_STATE")
        ? "This request can no longer be cancelled."
        : "Something went wrong. Try again.";
    return { ok: false, error: message };
  }

  revalidatePath("/passes");
  revalidatePath("/booking");
  revalidatePath("/");
  return { ok: true };
}
