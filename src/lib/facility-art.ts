import type { StaticImageData } from "next/image";
import basketballImg from "@/assets/web/basketball-sticker.webp";
import footballImg from "@/assets/web/football-sticker.webp";
import pickleballImg from "@/assets/web/pickleball-sticker.webp";
import volleyballImg from "@/assets/web/volleyball-sticker.webp";
import type { CardSummary, FacilityGroup } from "@/lib/facility-summary";

export const facilityArt: Record<FacilityGroup, StaticImageData> = {
  basketball: basketballImg,
  volleyball: volleyballImg,
  pickleball: pickleballImg,
  football: footballImg,
};

export const groupDetail: Record<FacilityGroup, { type: string; detail: string }> = {
  basketball: { type: "Indoor court", detail: "Full-size hardwood court with evening lighting." },
  volleyball: { type: "Indoor court", detail: "Regulation net and a bright, covered playing surface." },
  pickleball: { type: "Multi-sport court", detail: "Quick games, social doubles, and open weekend sessions." },
  football: { type: "Outdoor field", detail: "Field schedule is being finalized with campus athletics." },
};

/** The home page's courts when the database is down: no prices or counts, since those could be wrong. */
export const offlineCards: CardSummary[] = (["basketball", "volleyball", "pickleball", "football"] as const).map((group) => ({
  group,
  name: group,
  location: groupDetail[group].type,
  rateLabel: "",
  openToday: 0,
  overToday: false,
  bookable: false,
  href: null,
}));

/** Card hover photos from /public/photos (see /credits). */
export const groupPhoto: Record<FacilityGroup, string> = {
  basketball: "/photos/basketball-blue-court.jpg",
  volleyball: "/photos/volleyball-indoor.jpg",
  pickleball: "/photos/pickleball-shadows.jpg",
  football: "/photos/soccer-field.jpg",
};

/** Real ball photos for the page-wide ball layer. `label` is spoken ("Toss the soccer ball"). */
export const ballPhotos = [
  { group: "basketball", label: "basketball", src: "/balls/basketball.webp" },
  { group: "volleyball", label: "volleyball", src: "/balls/volleyball.webp" },
  { group: "pickleball", label: "pickleball", src: "/balls/pickleball.webp" },
  { group: "football", label: "soccer ball", src: "/balls/soccer.webp" },
] as const satisfies readonly { group: FacilityGroup; label: string; src: string }[];
