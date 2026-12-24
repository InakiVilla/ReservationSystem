import { unstable_rethrow } from "next/navigation";
import { getAvailability, listFacilities, summarizeForCards } from "@/lib/data/facilities";
import { offlineCards } from "@/lib/facility-art";
import { manilaToday } from "@/lib/time";
import HomeView from "./home-view";

export const metadata = { title: { absolute: "USP Reservations — Book a campus court" }, description: "See which basketball, volleyball and pickleball courts are open today at USP and request a block in a minute." };

export default async function Home() {
  // The hours and the courts are worth showing even when the database can't be reached.
  const cards = await Promise.all([listFacilities(), getAvailability(manilaToday())])
    .then(([facilities, availability]) => summarizeForCards(facilities, availability))
    .catch((error) => {
      unstable_rethrow(error);
      console.error(error);
      return null;
    });

  const todayLabel = new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", weekday: "long", day: "numeric", month: "long" }).format(new Date());
  return <HomeView cards={cards ?? offlineCards} isOffline={!cards} todayLabel={todayLabel} />;
}
