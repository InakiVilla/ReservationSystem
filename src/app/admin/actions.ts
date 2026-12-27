"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { mergeConsecutive } from "@/lib/calendar-grid";
import { friendlyError, SIGN_IN, signedIn } from "@/lib/action-errors";

export type ActionResult = { ok: boolean; error?: string };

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
  if (error) return { ok: false, error: friendlyError(error) };
  refresh();
  return { ok: true };
}

/** Staff cancel an approved booking; the database allows admins, frees the block and keeps the reason for the student. */
export async function adminCancelReservation(id: string, reason?: string): Promise<ActionResult> {
  const supabase = await createClient();
  if (!(await signedIn(supabase))) return SIGN_IN;
  const { error } = await supabase.rpc("cancel_reservation", { p_id: id, p_note: reason?.trim() || undefined });
  if (error) {
    return {
      ok: false,
      error: friendlyError(error, {
        PAST: "That booking has already started, so it can't be cancelled.",
        BAD_STATE: "This booking can no longer be cancelled.",
      }),
    };
  }
  refresh();
  return { ok: true };
}

/** Someone scanned the wrong pass: the booking goes back to approved and its code works again. */
export async function undoCheckIn(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  if (!(await signedIn(supabase))) return SIGN_IN;
  const { error } = await supabase.rpc("undo_check_in", { p_id: id });
  if (error) return { ok: false, error: friendlyError(error, { BAD_STATE: "Only a check-in from today can be undone." }) };
  refresh();
  return { ok: true };
}

/** paid = true marks it verified; false undoes a mistaken verify. */
export async function setPaymentVerified(id: string, paid: boolean): Promise<ActionResult> {
  const supabase = await createClient();
  if (!(await signedIn(supabase))) return SIGN_IN;
  const { error } = await supabase.rpc(paid ? "verify_payment" : "unverify_payment", { p_id: id });
  if (error) return { ok: false, error: friendlyError(error) };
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
  if (availabilityError) return { ok: false, error: friendlyError(availabilityError) };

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
  if (error) return { ok: false, error: friendlyError(error) };
  refresh();
  return { ok: true };
}

/** Undo a maintenance block; the database checks the admin role and writes the audit row. */
export async function deleteBlock(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  if (!(await signedIn(supabase))) return SIGN_IN;
  const { error } = await supabase.rpc("delete_block", { p_id: id });
  if (error) return { ok: false, error: friendlyError(error, { BAD_STATE: "That block was already removed." }) };
  refresh();
  return { ok: true };
}
