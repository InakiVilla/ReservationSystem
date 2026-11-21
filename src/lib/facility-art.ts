import type { StaticImageData } from "next/image";
import basketballImg from "@/assets/processed/court-club-basketball-sticker.png";
import footballImg from "@/assets/processed/court-club-football-sticker.png";
import pickleballImg from "@/assets/processed/court-club-pickleball-sticker.png";
import volleyballImg from "@/assets/processed/court-club-volleyball-sticker.png";
import type { FacilityGroup } from "@/lib/facility-summary";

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

/** Card hover photos from /public/photos (see /credits). Football has none. */
export const groupPhoto: Partial<Record<FacilityGroup, string>> = {
  basketball: "/photos/basketball-blue-court.jpg",
  volleyball: "/photos/volleyball-indoor.jpg",
  pickleball: "/photos/pickleball-shadows.jpg",
};

/** All five photos, for the facilities photo trail. */
export const trailPhotos = [
  "/photos/basketball-blue-court.jpg",
  "/photos/pickleball-shadows.jpg",
  "/photos/volleyball-indoor.jpg",
  "/photos/campus-court-aerial.jpg",
  "/photos/pickleball-night.jpg",
];
