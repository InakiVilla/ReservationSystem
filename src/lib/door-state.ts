export type DoorState = "valid" | "owner" | "checked" | "wrong-day" | "invalid";

/**
 * What the door screen answers. Staff get "valid" only for an approved pass whose day is today, the same
 * rule check_in enforces. The person who booked never sees the staff answer: their own screen (or a
 * screenshot of it) must not pass for a check at the door.
 */
export function doorState(
  pass: { status: string; bookingDate: string; checkedInAt: string | null } | null,
  today: string,
  isStaff: boolean,
): DoorState {
  if (!pass || (!pass.checkedInAt && pass.status !== "approved")) return "invalid";
  if (isStaff && pass.bookingDate !== today) return "wrong-day";
  if (pass.checkedInAt) return "checked";
  return isStaff ? "valid" : "owner";
}
