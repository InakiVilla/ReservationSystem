import { ImageResponse } from "next/og";

export const alt = "USP Reservations: book a campus court";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Same poster as the home hero: court blue with the gold headline.
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: 96,
          background: "#6a94ea",
          color: "#17191f",
        }}
      >
        <div style={{ fontSize: 40, fontWeight: 700, color: "#fff" }}>USP Reservations</div>
        <div style={{ fontSize: 128, fontWeight: 800, lineHeight: 1, letterSpacing: -4, color: "#f8c220", marginTop: 24 }}>
          Book a court.
        </div>
        <div style={{ fontSize: 36, color: "#fff", marginTop: 32 }}>Basketball · Volleyball · Pickleball</div>
      </div>
    ),
    size,
  );
}
