import basketballImg from "@/assets/processed/court-club-basketball-sticker.png";
import footballImg from "@/assets/processed/court-club-football-sticker.png";
import pickleballImg from "@/assets/processed/court-club-pickleball-sticker.png";
import volleyballImg from "@/assets/processed/court-club-volleyball-sticker.png";

export const facilityImages = {
  basketball: basketballImg.src,
  volleyball: volleyballImg.src,
  pickleball: pickleballImg.src,
  football: footballImg.src,
} as const;

export const facilities = [
  { id: "basketball", name: "Basketball Court", type: "Indoor court", location: "Athletics Center · Level 1", capacity: "20 players", rate: "₱180 / 2 hrs", detail: "Full-size hardwood court with evening lighting.", availability: "2 open slots" },
  { id: "volleyball", name: "Volleyball Court", type: "Indoor court", location: "Athletics Center · Level 2", capacity: "12 players", rate: "₱150 / 2 hrs", detail: "Regulation net and a bright, covered playing surface.", availability: "1 open slot" },
  { id: "pickleball", name: "Pickleball Court", type: "Multi-sport court", location: "West Campus · Courts A–C", capacity: "4 players", rate: "Free", detail: "Quick games, social doubles, and open weekend sessions.", availability: "4 open slots" },
  { id: "football", name: "Football Field", type: "Outdoor field", location: "South Field Complex", capacity: "22 players", rate: "Schedule pending", detail: "Field schedule is being finalized with campus athletics.", availability: "Ask facility staff" },
] as const;

export type FacilityId = (typeof facilities)[number]["id"];
