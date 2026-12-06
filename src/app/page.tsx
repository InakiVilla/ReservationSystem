import { getAvailability, listFacilities, summarizeForCards } from "@/lib/data/facilities";
import { manilaToday } from "@/lib/time";
import HomeView from "./home-view";

export const metadata = { title: { absolute: "USP Reservations — Book a campus court" }, description: "See which basketball, volleyball and pickleball courts are open today at USP and request a block in a minute." };

export default async function Home() {
  const [facilities, availability] = await Promise.all([
    listFacilities(),
    getAvailability(manilaToday()),
  ]);

  const todayLabel = new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", weekday: "long", day: "numeric", month: "long" }).format(new Date());
  return <HomeView cards={summarizeForCards(facilities, availability)} todayLabel={todayLabel} />;
}
