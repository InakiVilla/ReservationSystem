import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/auth/validate";

/**
 * Email links (confirm account, reset password) land here with a one-time code.
 * Trading it for a session signs the person in, then they go on to `next`.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = safeNext(searchParams.get("next"));

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, origin));
  }
  // Expired, already used, or opened in a different browser from the one that asked for it.
  return NextResponse.redirect(new URL("/login?link=expired", origin));
}
