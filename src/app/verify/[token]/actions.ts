"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function checkIn(token: string): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Please sign in again." };
  const { error } = await supabase.rpc("check_in", { p_token: token });
  if (error) {
    if (error.message.startsWith("BAD_STATE")) {
      const text = error.message.replace(/^BAD_STATE:\s*/, "");
      return { ok: false, error: text.charAt(0).toUpperCase() + text.slice(1) + "." };
    }
    if (error.message.startsWith("NOT_ALLOWED")) return { ok: false, error: "Only facility staff can check people in." };
    return { ok: false, error: "Something went wrong. Try again." };
  }
  revalidatePath(`/verify/${token}`);
  revalidatePath("/admin");
  revalidatePath("/passes");
  return { ok: true };
}
