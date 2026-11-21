import { requireUser } from "@/lib/auth/dal";
import { getAvailability, listFacilities } from "@/lib/data/facilities";
import { bookingDates } from "@/lib/time";
import type { FacilityGroup } from "@/lib/facility-summary";
import BookingFlow from "./booking-flow";

const BOOKABLE_GROUPS: FacilityGroup[] = ["basketball", "volleyball", "pickleball"];

export default async function BookingPage({ searchParams }: PageProps<"/booking">) {
  const user = await requireUser("/booking");
  const params = await searchParams;

  const dates = bookingDates();
  const requestedDate = typeof params.date === "string" ? params.date : null;
  const date = dates.find((d) => d.iso === requestedDate) ?? dates[0];

  const requested = typeof params.facility === "string" ? params.facility : null;
  const initialGroup = BOOKABLE_GROUPS.find((g) => g === requested) ?? "basketball";

  const [facilities, availability] = await Promise.all([listFacilities(), getAvailability(date.iso)]);

  return (
    <BookingFlow
      role={user.role}
      dates={dates}
      dateIso={date.iso}
      initialGroup={initialGroup}
      facilities={facilities}
      availability={availability}
    />
  );
}
