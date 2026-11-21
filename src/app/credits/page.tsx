import Image from "next/image";
import BrandHeader from "@/components/BrandHeader";

const photos = [
  { file: "basketball-blue-court.jpg", title: "Basketball on Blue Indoor Court with Wood Flooring", by: "Reinis Brūzītis", id: 34688571 },
  { file: "pickleball-shadows.jpg", title: "A Pickleball Court", by: "Connor Scott McManus", id: 15390858 },
  { file: "volleyball-indoor.jpg", title: "Teenager Girls Playing Volleyball at an Indoor Court", by: "Tom Fisk", id: 17557539 },
  { file: "campus-court-aerial.jpg", title: "Basketball Court", by: "Alfin Auzikri", id: 2968077 },
  { file: "pickleball-night.jpg", title: "Woman Playing Pickleball at Night in Scottsdale", by: "Jessie Kiermayr", id: 35775691 },
];

export const metadata = { title: "Photo credits — USP Reservations" };

export default function Credits() {
  return (
    <div className="app-shell app-shell--cream">
      <BrandHeader />
      <main className="auth-page">
        <div className="page-heading" data-reveal>
          <div>
            <h1>
              Photo
              <br />
              <span>credits.</span>
            </h1>
          </div>
          <p>Photos are free to use from Pexels. The sticker art is original to this site. The peelable stickers use the Sticker Peel component from React Bits (reactbits.dev).</p>
        </div>
        <ul className="credits-list">
          {photos.map((p) => (
            <li key={p.id} className="credits-item">
              <Image src={`/photos/${p.file}`} alt="" width={160} height={107} className="credits-thumb" />
              <div>
                <strong>{p.title}</strong>
                <p>
                  {p.by} ·{" "}
                  <a href={`https://www.pexels.com/photo/${p.id}/`} target="_blank" rel="noreferrer">
                    Pexels
                  </a>
                </p>
              </div>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
