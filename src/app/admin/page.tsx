import { requireAdmin } from "@/lib/auth/dal";
import { listAudit } from "@/lib/data/audit";
import { getAvailability, listFacilities, listUpcomingBlocks } from "@/lib/data/facilities";
import { listQueue } from "@/lib/data/reservations";
import { buildCalendarGrid } from "@/lib/calendar-grid";
import { bookingDates } from "@/lib/time";
import AdminDesk from "./admin-desk";

export const metadata = { title: "Facility desk", robots: { index: false } };

export default async function AdminPage({ searchParams }: PageProps<"/admin">) {
  await requireAdmin();
  const params = await searchParams;

  const dates = bookingDates();
  const requested = typeof params.date === "string" ? params.date : null;
  const date = dates.find((d) => d.iso === requested) ?? dates[0];

  const [queue, facilities, availability, audit, blocks] = await Promise.all([
    listQueue("all"),
    listFacilities(),
    getAvailability(date.iso),
    listAudit(20),
    listUpcomingBlocks(),
  ]);

  return (
    <AdminDesk
      queue={queue}
      facilities={facilities}
      availability={availability}
      grid={buildCalendarGrid(facilities, availability, queue)}
      audit={audit}
      blocks={blocks}
      dates={dates}
      dateIso={date.iso}
    />
  );
}
