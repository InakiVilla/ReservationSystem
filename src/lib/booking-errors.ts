const BY_CODE: [string, string][] = [
  ["FACILITY_UNAVAILABLE", "This facility is not taking bookings yet."],
  ["OUTSIDE_HOURS", "That time is outside opening hours."],
  ["OUT_OF_WINDOW", "You can book up to 14 days ahead."],
  ["PAST", "That time has already started."],
  ["LIMIT_EXCEEDED", "You can book up to 4 hours per court per day."],
  ["BLOCKED", "That court is closed for maintenance then."],
  ["TOO_MANY_PENDING", "You have 6 blocks waiting for a decision. Wait before booking more."],
  ["NOT_SIGNED_IN", "Please sign in again."],
];

/** Turns a Postgres error from create_reservation into copy that is safe to show. */
export function mapBookingError(e: { code?: string; message?: string }): string {
  if (e.code === "23P01") return "Someone just took that slot. Pick another time.";
  // 23514: a crafted request with a missing or open-ended time range.
  if (e.code === "23514") return "That time is outside opening hours.";
  const message = e.message ?? "";
  for (const [code, text] of BY_CODE) {
    if (message.startsWith(code)) return text;
  }
  return "Something went wrong. Try again.";
}
