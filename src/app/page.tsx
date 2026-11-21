import { getAvailability, listFacilities, summarizeForCards } from "@/lib/data/facilities";
import { manilaToday } from "@/lib/time";
import HomeView from "./home-view";

export default async function Home() {
  const [facilities, availability] = await Promise.all([
    listFacilities(),
    getAvailability(manilaToday()),
  ]);

  return <HomeView cards={summarizeForCards(facilities, availability)} />;
}
