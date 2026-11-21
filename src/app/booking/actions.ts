"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { mapBookingError } from "@/lib/booking-errors";

export type SubmitInput = {
  bookingDate: string;
  items: { facilityId: string; start: string; end: string }[];
  paymentRef?: string;
};

export type SubmitResult =
  | { ok: true; code: string; total: number }
  | { ok: false; error: string };

/** The client never sends a price. create_reservation computes it in SQL. */
export async function submitReservation(input: SubmitInput): Promise<SubmitResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Please sign in again." };

  const { data, error } = await supabase.rpc("create_reservation", {
    p_booking_date: input.bookingDate,
    p_items: input.items.map((i) => ({ facility_id: i.facilityId, start: i.start, end: i.end })),
    p_payment_ref: input.paymentRef?.trim() || undefined,
  });
  if (error) return { ok: false, error: mapBookingError(error) };

  const row = data?.[0];
  if (!row) return { ok: false, error: "Something went wrong. Try again." };

  revalidatePath("/booking");
  revalidatePath("/passes");
  revalidatePath("/");
  return { ok: true, code: row.code, total: Number(row.total_php) };
}
