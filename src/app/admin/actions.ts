"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { mergeConsecutive } from "@/lib/calendar-grid";

export type ActionResult = { ok: boolean; error?: string };

function adminError(message: string): string {
  if (message.startsWith("NOT_SIGNED_IN")) return "Please sign in again.";
  if (message.startsWith("NOT_ALLOWED")) return "Only facility staff can do that.";
  if (message.startsWith("BAD_STATE")) return "That request was already handled. Refresh to see it.";
  if (message.startsWith("BLOCK_CONFLICT"))
    return `These requests overlap: ${message.replace(/^BLOCK_CONFLICT:\s*/, "")}. Reject them first.`;
  return "Something went wrong. Try again.";
}

const SIGN_IN: ActionResult = { ok: false, error: "Please sign in again." };

/** An expired session would otherwise reach Postgres as anon and come back as a generic error. */
async function signedIn(supabase: Awaited<ReturnType<typeof createClient>>) {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return Boolean(user);
}

function refresh() {
  revalidatePath("/admin");
  revalidatePath("/passes");
  revalidatePath("/booking");
  revalidatePath("/");
}

export async function decideReservation(
  id: string,
  decision: "approved" | "rejected",
  note?: string,
): Promise<ActionResult> {
  const supabase = await createClient();
  if (!(await signedIn(supabase))) return SIGN_IN;
  const { error } = await supabase.rpc("decide_reservation", {
    p_id: id,
    p_decision: decision,
    p_note: note?.trim() || undefined,
  });
  if (error) return { ok: false, error: adminError(error.message) };
  refresh();
  return { ok: true };
}

export async function verifyPayment(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  if (!(await signedIn(supabase))) return SIGN_IN;
  const { error } = await supabase.rpc("verify_payment", { p_id: id });
  if (error) return { ok: false, error: adminError(error.message) };
  refresh();
  return { ok: true };
}

export async function createBlock(input: {
  facilityId: string;
  date: string;
  blockStarts: string[];
  reason: string;
}): Promise<ActionResult> {
  const supabase = await createClient();
  if (!(await signedIn(supabase))) return SIGN_IN;
  const { data: rows, error: availabilityError } = await supabase.rpc("get_availability", { p_date: input.date });
  if (availabilityError) return { ok: false, error: adminError(availabilityError.message) };

  const wanted = new Set(input.blockStarts.map((s) => new Date(s).getTime()));
  const blocks = rows
    .filter((r) => r.facility_id === input.facilityId && r.block_start && wanted.has(new Date(r.block_start).getTime()))
    .map((r) => ({ start: r.block_start, end: r.block_end }));
  if (blocks.length === 0) return { ok: false, error: "Pick at least one block." };

  // One call, one transaction: a conflict in any range saves none of them.
  const { error } = await supabase.rpc("create_blocks", {
    p_facility_id: input.facilityId,
    p_ranges: mergeConsecutive(blocks),
    p_reason: input.reason.trim(),
  });
  if (error) return { ok: false, error: adminError(error.message) };
  refresh();
  return { ok: true };
}
