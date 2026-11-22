"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { friendlyError, SIGN_IN, signedIn } from "@/lib/action-errors";

export async function checkIn(token: string): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createClient();
  if (!(await signedIn(supabase))) return SIGN_IN;
  const { error } = await supabase.rpc("check_in", { p_token: token });
  if (error) {
    return {
      ok: false,
      error: friendlyError(error, {
        // The SQL detail is written for staff ("this pass is not for today"), so show it as a sentence.
        BAD_STATE: (detail) => detail.charAt(0).toUpperCase() + detail.slice(1) + ".",
        NOT_ALLOWED: "Only facility staff can check people in.",
      }),
    };
  }
  revalidatePath(`/verify/${token}`);
  revalidatePath("/admin");
  revalidatePath("/passes");
  return { ok: true };
}
