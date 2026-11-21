import { facilities, type FacilityId } from "@/lib/facilities";
import { requireUser } from "@/lib/auth/dal";
import BookingFlow from "./booking-flow";

export default async function BookingPage({
  searchParams,
}: PageProps<"/booking">) {
  const user = await requireUser("/booking");
  const params = await searchParams;
  const requested = typeof params.facility === "string" ? params.facility : null;
  const initialFacilityId: FacilityId =
    requested && facilities.some((facility) => facility.id === requested)
      ? (requested as FacilityId)
      : "basketball";

  return <BookingFlow initialFacilityId={initialFacilityId} role={user.role} />;
}
