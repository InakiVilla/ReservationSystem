/** Database errors start with a code, e.g. "PAST: that block has already started". */
export type ErrorCode =
  | "NOT_SIGNED_IN" | "NOT_ALLOWED" | "BAD_STATE" | "EMPTY" | "OUT_OF_WINDOW"
  | "TOO_MANY_PENDING" | "FACILITY_UNAVAILABLE" | "OUTSIDE_HOURS" | "PAST"
  | "BLOCKED" | "LIMIT_EXCEEDED" | "BLOCK_CONFLICT";

/** Text, or a function of the detail after "CODE: ". */
type Message = string | ((detail: string) => string);

export const ERROR_TEXT: Record<ErrorCode, Message> = {
  NOT_SIGNED_IN: "Please sign in again.",
  NOT_ALLOWED: "Only facility staff can do that.",
  BAD_STATE: "That request was already handled. The list is up to date now.",
  EMPTY: "Pick at least one block.",
  OUT_OF_WINDOW: "You can book up to 14 days ahead.",
  TOO_MANY_PENDING: "You have 6 blocks waiting for a decision. Wait before booking more.",
  FACILITY_UNAVAILABLE: "This facility is not taking bookings yet.",
  OUTSIDE_HOURS: "That time is outside opening hours.",
  PAST: "That time has already started.",
  BLOCKED: "That court is closed for maintenance then.",
  LIMIT_EXCEEDED: "You can book up to 4 hours per court per day.",
  BLOCK_CONFLICT: (codes) => `These requests overlap: ${codes}. Reject them first.`,
};

export const GENERIC = "Something went wrong. Try again.";
/** The answer never arrived (signal lost, or the site is unreachable), so it may or may not have gone through. */
export const NO_ANSWER = "Lost the connection. Check your signal, then try again.";
export const noAnswer = () => ({ ok: false as const, error: NO_ANSWER });
export const SIGN_IN = { ok: false as const, error: "Please sign in again." };

/** Turns a Postgres error into text that is safe to show. Unknown errors never leak. */
export function friendlyError(
  e: { code?: string; message?: string },
  overrides: Partial<Record<ErrorCode, Message>> = {},
): string {
  if (e.code === "23P01") return "Someone just took that slot. Pick another time.";
  // 23514: a length limit (constraints named *_length), or a crafted request with an open-ended time range.
  if (e.code === "23514") return /_length/.test(e.message ?? "") ? "That text is too long." : "That time is outside opening hours.";
  const match = /^([A-Z_]+):\s*([\s\S]*)$/.exec(e.message ?? "");
  if (!match || !(match[1] in ERROR_TEXT)) return GENERIC;
  const code = match[1] as ErrorCode;
  const text = code in overrides ? overrides[code]! : ERROR_TEXT[code];
  return typeof text === "function" ? text(match[2]) : text;
}

/** An expired session would otherwise reach Postgres as anon and come back as a generic error. */
export async function signedIn(supabase: { auth: { getUser: () => Promise<{ data: { user: unknown } }> } }) {
  const { data: { user } } = await supabase.auth.getUser();
  return Boolean(user);
}
