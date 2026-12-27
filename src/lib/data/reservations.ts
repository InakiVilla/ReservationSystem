import { createClient } from "@/lib/supabase/server";
import type { HeldBlocks } from "@/lib/booking-limits";
import { timeRangeLabel } from "@/lib/format";
import {
  parsePeriod,
  type QueueItem,
  type ReservationStatus,
  type ReservationView,
} from "@/lib/reservation-view";

export type { PaymentStatus, QueueItem, ReservationStatus, ReservationView } from "@/lib/reservation-view";
export { splitUpcoming } from "@/lib/reservation-view";

const COLUMNS = `
  id, code, status, booking_date, total_php, payment_status, payment_ref, decision_note, created_at,
  profiles!reservations_user_id_fkey ( full_name, role ),
  reservation_items ( period, facilities ( name, location ) ),`;
const SELECT = `${COLUMNS} check_in_tokens ( token, checked_in_at )` as const;
// !inner turns the token filter into "only reservations with this token".
const SELECT_BY_TOKEN = `${COLUMNS} check_in_tokens!inner ( token, checked_in_at )` as const;

const selectReservations = (supabase: Awaited<ReturnType<typeof createClient>>) =>
  supabase.from("reservations").select(SELECT);
type ReservationRow = NonNullable<Awaited<ReturnType<typeof selectReservations>>["data"]>[number];

function toQueueItem(row: ReservationRow): QueueItem & { checkedInAt: string | null } {
  const items = row.reservation_items
    .map((i) => {
      const { start, end } = parsePeriod(i.period);
      return {
        facilityName: i.facilities.name,
        location: i.facilities.location,
        label: timeRangeLabel(start, end),
        start,
        end,
      };
    })
    .sort((a, b) => a.start.localeCompare(b.start));

  return {
    id: row.id,
    code: row.code,
    status: row.status,
    bookingDate: row.booking_date,
    items,
    totalPhp: Number(row.total_php),
    paymentStatus: row.payment_status,
    checkInToken: row.check_in_tokens?.token ?? null,
    decisionNote: row.decision_note,
    checkedInAt: row.check_in_tokens?.checked_in_at ?? null,
    userName: row.profiles.full_name,
    userRole: row.profiles.role,
    paymentRef: row.payment_ref,
    createdAt: row.created_at,
  };
}

/** The signed-in user's reservations. RLS limits the rows, so admins use listQueue for everyone. */
export async function listMyReservations(userId: string): Promise<ReservationView[]> {
  const supabase = await createClient();
  const { data, error } = await selectReservations(supabase)
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw new Error(`Could not load reservations: ${error.message}`);
  return data.map(toQueueItem);
}

/** What the user already holds: blocks per court on one day, and blocks still waiting for staff on any day. */
export async function heldBlocks(userId: string, dateIso: string): Promise<HeldBlocks> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("reservations")
    .select("status, booking_date, reservation_items ( facility_id )")
    .eq("user_id", userId)
    .in("status", ["pending", "approved", "completed"])
    .or(`status.eq.pending,booking_date.eq.${dateIso}`);
  if (error) throw new Error(`Could not load your bookings: ${error.message}`);

  const held: HeldBlocks = { onDay: {}, waiting: 0 };
  for (const r of data) {
    if (r.status === "pending") held.waiting += r.reservation_items.length;
    if (r.booking_date === dateIso) for (const i of r.reservation_items) held.onDay[i.facility_id] = (held.onDay[i.facility_id] ?? 0) + 1;
  }
  return held;
}

/** Admin queue. RLS returns every reservation to admins and nothing else to anyone. */
export async function listQueue(filter: "all" | ReservationStatus = "all", q = ""): Promise<QueueItem[]> {
  const supabase = await createClient();
  // shortcut: search runs in the browser over the newest 1000, move it to the server past that
  let query = selectReservations(supabase).order("created_at", { ascending: false }).limit(1000);
  if (filter !== "all") query = query.eq("status", filter);
  const { data, error } = await query;
  if (error) throw new Error(`Could not load the queue: ${error.message}`);

  const needle = q.trim().toLowerCase();
  const rows = data.map(toQueueItem);
  return needle
    ? rows.filter((r) => r.code.toLowerCase().includes(needle) || r.userName.toLowerCase().includes(needle))
    : rows;
}

export async function getByToken(token: string): Promise<(QueueItem & { checkedInAt: string | null }) | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("reservations")
    .select(SELECT_BY_TOKEN)
    .eq("check_in_tokens.token", token)
    .maybeSingle();
  if (error) throw new Error(`Could not load the pass: ${error.message}`);
  if (!data) return null; // no such token, or RLS hides it from this user
  return toQueueItem(data);
}
