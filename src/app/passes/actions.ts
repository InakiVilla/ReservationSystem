"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { friendlyError, GENERIC, SIGN_IN, signedIn } from "@/lib/action-errors";

export async function cancelReservation(id: string): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createClient();
  if (!(await signedIn(supabase))) return SIGN_IN;

  const { error } = await supabase.rpc("cancel_reservation", { p_id: id });
  if (error) {
    return {
      ok: false,
      error: friendlyError(error, {
        PAST: "That time has already started, so it can't be cancelled.",
        BAD_STATE: "This request can no longer be cancelled.",
        NOT_ALLOWED: GENERIC,
      }),
    };
  }

  revalidatePath("/passes");
  revalidatePath("/booking");
  revalidatePath("/");
  return { ok: true };
}
