export type DoorState = "valid" | "owner" | "checked" | "used" | "wrong-day" | "invalid" | "no-access";

/**
 * What the door screen answers. Staff get "valid" only for an approved pass whose day is today, the same
 * rule check_in enforces. The person who booked never sees the staff answer: their own screen (or a
 * screenshot of it) must not pass for a check at the door. A code that was already scanned is "used" for
 * staff: a copy of it must not look like a fresh check-in. The database hides other people's passes from
 * everyone but staff, so to any other account a missing pass is one it can't check, not a fake one.
 */
export function doorState(
  pass: { status: string; bookingDate: string; checkedInAt: string | null } | null,
  today: string,
  isStaff: boolean,
): DoorState {
  if (!pass) return isStaff ? "invalid" : "no-access";
  if (!pass.checkedInAt && pass.status !== "approved") return "invalid";
  if (isStaff && pass.bookingDate !== today) return "wrong-day";
  if (pass.checkedInAt) return isStaff ? "used" : "checked";
  return isStaff ? "valid" : "owner";
}
