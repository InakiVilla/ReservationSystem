import { requireUser } from "@/lib/auth/dal";
import { getAvailability, listFacilities } from "@/lib/data/facilities";
import { heldBlocks } from "@/lib/data/reservations";
import { bookingDates } from "@/lib/time";
import { dayOver, type FacilityGroup } from "@/lib/facility-summary";
import BookingFlow from "./booking-flow";

export const metadata = { title: "Book a court", description: "Pick a court, a day and a time block, then send your request to campus staff.", robots: { index: false } };

const BOOKABLE_GROUPS: FacilityGroup[] = ["basketball", "volleyball", "pickleball"];

export default async function BookingPage({ searchParams }: PageProps<"/booking">) {
  const params = await searchParams;
  // Signing in again comes back to the same court and day, where the picks are waiting.
  const query = new URLSearchParams(Object.entries(params).filter((e): e is [string, string] => typeof e[1] === "string"));
  const user = await requireUser(query.size ? `/booking?${query}` : "/booking");

  const dates = bookingDates();
  const requestedDate = typeof params.date === "string" ? params.date : null;
  const chosen = dates.find((d) => d.iso === requestedDate);

  const requested = typeof params.facility === "string" ? params.facility : null;
  const initialGroup = BOOKABLE_GROUPS.find((g) => g === requested) ?? "basketball";

  const [facilities, firstDay] = await Promise.all([listFacilities(), getAvailability((chosen ?? dates[0]).iso)]);
  // Late in the evening today has nothing left to book: open on tomorrow, unless a day was asked for.
  const courtIds = facilities.filter((f) => f.type === initialGroup).map((f) => f.id);
  const skipToday = !chosen && dayOver(firstDay, courtIds);
  const date = chosen ?? dates[skipToday ? 1 : 0];
  const [availability, held] = await Promise.all([skipToday ? getAvailability(date.iso) : firstDay, heldBlocks(user.id, date.iso)]);

  return (
    <BookingFlow
      role={user.role}
      dates={dates}
      dateIso={date.iso}
      initialGroup={initialGroup}
      facilities={facilities}
      availability={availability}
      held={held}
      userId={user.id}
      gcashQr={process.env.GCASH_QR_SRC || null}
    />
  );
}
