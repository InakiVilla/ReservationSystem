import { facilities, type FacilityId } from "@/lib/facilities";
import BookingFlow from "./booking-flow";

export default async function BookingPage({
  searchParams,
}: PageProps<"/booking">) {
  const params = await searchParams;
  const requested = typeof params.facility === "string" ? params.facility : null;
  const initialFacilityId: FacilityId =
    requested && facilities.some((facility) => facility.id === requested)
      ? (requested as FacilityId)
      : "basketball";

  return <BookingFlow initialFacilityId={initialFacilityId} />;
}
