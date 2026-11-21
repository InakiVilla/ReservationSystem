import { createClient } from "@/lib/supabase/server";
import { timeRangeLabel } from "@/lib/format";
import type { UserRole } from "@/lib/pricing";
import {
  parsePeriod,
  type PaymentStatus,
  type QueueItem,
  type ReservationStatus,
  type ReservationView,
} from "@/lib/reservation-view";

export type { PaymentStatus, QueueItem, ReservationStatus, ReservationView } from "@/lib/reservation-view";
export { splitUpcoming } from "@/lib/reservation-view";

type RawReservation = {
  id: string;
  code: string;
  status: ReservationStatus;
  booking_date: string;
  total_php: number;
  payment_status: PaymentStatus;
  payment_ref: string | null;
  created_at: string;
  profiles: { full_name: string; role: UserRole } | null;
  reservation_items: { period: string; facilities: { name: string; location: string } | null }[];
  check_in_tokens: { token: string; checked_in_at: string | null } | null;
};

const SELECT = `
  id, code, status, booking_date, total_php, payment_status, payment_ref, created_at,
  profiles!reservations_user_id_fkey ( full_name, role ),
  reservation_items ( period, facilities ( name, location ) ),
  check_in_tokens ( token, checked_in_at )
`;

function toQueueItem(row: RawReservation): QueueItem & { checkedInAt: string | null } {
  const items = row.reservation_items
    .map((i) => {
      const { start, end } = parsePeriod(i.period);
      return {
        facilityName: i.facilities?.name ?? "Facility",
        location: i.facilities?.location ?? "",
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
    checkedInAt: row.check_in_tokens?.checked_in_at ?? null,
    userName: row.profiles?.full_name ?? "",
    userRole: row.profiles?.role ?? "student",
    paymentRef: row.payment_ref,
    createdAt: row.created_at,
  };
}

/** The signed-in user's reservations. RLS limits the rows, so admins use listQueue for everyone. */
export async function listMyReservations(userId: string): Promise<ReservationView[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("reservations")
    .select(SELECT)
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw new Error(`Could not load reservations: ${error.message}`);
  return (data as unknown as RawReservation[]).map(toQueueItem);
}

/** Admin queue. RLS returns every reservation to admins and nothing else to anyone. */
export async function listQueue(filter: "all" | ReservationStatus = "all", q = ""): Promise<QueueItem[]> {
  const supabase = await createClient();
  // shortcut: search runs in the browser over the newest 1000, move it to the server past that
  let query = supabase.from("reservations").select(SELECT).order("created_at", { ascending: false }).limit(1000);
  if (filter !== "all") query = query.eq("status", filter);
  const { data, error } = await query;
  if (error) throw new Error(`Could not load the queue: ${error.message}`);

  const needle = q.trim().toLowerCase();
  const rows = (data as unknown as RawReservation[]).map(toQueueItem);
  return needle
    ? rows.filter((r) => r.code.toLowerCase().includes(needle) || r.userName.toLowerCase().includes(needle))
    : rows;
}

export async function getByToken(token: string): Promise<(QueueItem & { checkedInAt: string | null }) | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("reservations")
    .select(SELECT.replace("check_in_tokens (", "check_in_tokens!inner ("))
    .eq("check_in_tokens.token", token)
    .maybeSingle();
  if (error || !data) return null;
  return toQueueItem(data as unknown as RawReservation);
}
