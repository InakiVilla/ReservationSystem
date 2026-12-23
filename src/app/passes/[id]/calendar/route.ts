import { headers } from "next/headers";
import { requireUser } from "@/lib/auth/dal";
import { calendarEvents, icsFile } from "@/lib/calendar";
import { listMyReservations } from "@/lib/data/reservations";
import { siteUrl } from "@/lib/site-url";

/** The calendar file for one of the user's own approved bookings. */
export async function GET(_request: Request, ctx: RouteContext<"/passes/[id]/calendar">) {
  const user = await requireUser("/passes");
  const { id } = await ctx.params;
  const booking = (await listMyReservations(user.id)).find((r) => r.id === id && r.status === "approved");
  if (!booking) return new Response("No approved booking here.", { status: 404 });

  const h = await headers();
  const passesUrl = `${siteUrl(process.env.NEXT_PUBLIC_SITE_URL, (name) => h.get(name))}/passes`;
  return new Response(icsFile(booking.code, calendarEvents(booking.items), passesUrl), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      // inline, not attachment: iPhones then open their "Add to Calendar" sheet
      "Content-Disposition": `inline; filename="${booking.code}.ics"`,
    },
  });
}
