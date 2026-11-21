import Image from "next/image";
import BrandHeader from "@/components/BrandHeader";

const photos = [
  { file: "/photos/basketball-blue-court.jpg", title: "Basketball on Blue Indoor Court with Wood Flooring", by: "Reinis Brūzītis", href: "https://www.pexels.com/photo/34688571/", source: "Pexels", license: "Pexels License" },
  { file: "/photos/pickleball-shadows.jpg", title: "A Pickleball Court", by: "Connor Scott McManus", href: "https://www.pexels.com/photo/15390858/", source: "Pexels", license: "Pexels License" },
  { file: "/photos/volleyball-indoor.jpg", title: "Teenager Girls Playing Volleyball at an Indoor Court", by: "Tom Fisk", href: "https://www.pexels.com/photo/17557539/", source: "Pexels", license: "Pexels License" },
  { file: "/photos/campus-court-aerial.jpg", title: "Basketball Court", by: "Alfin Auzikri", href: "https://www.pexels.com/photo/2968077/", source: "Pexels", license: "Pexels License" },
  { file: "/photos/pickleball-night.jpg", title: "Woman Playing Pickleball at Night in Scottsdale", by: "Jessie Kiermayr", href: "https://www.pexels.com/photo/35775691/", source: "Pexels", license: "Pexels License" },
  { file: "/balls/basketball.webp", title: "Basketball Ball on Pavement", by: "Sara Mazin", href: "https://www.pexels.com/photo/20634516/", source: "Pexels", license: "Pexels License" },
  { file: "/balls/volleyball.webp", title: "Close-Up of Volleyball on Indoor Court", by: "Oleksandr Plakhota", href: "https://www.pexels.com/photo/close-up-of-volleyball-on-indoor-court-30307746/", source: "Pexels", license: "Pexels License" },
  { file: "/balls/pickleball.webp", title: "Pickleball on blue and green court", by: "Laura Tang", href: "https://unsplash.com/photos/pickleball-on-blue-and-green-court-9AwSPN41C8U", source: "Unsplash", license: "Unsplash License" },
  { file: "/balls/soccer.webp", title: "Black and White Ball on Green Grass Field", by: "Stephen Andrews", href: "https://www.pexels.com/photo/black-and-white-ball-on-green-grass-field-9381825", source: "Pexels", license: "Pexels License" },
  { file: "/photos/soccer-field.jpg", title: "Lines in Grass of Soccer Field", by: "Jan van der Wolf", href: "https://www.pexels.com/photo/lines-in-grass-of-soccer-field-21327105", source: "Pexels", license: "Pexels License" },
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
          <p>Photos are free to use under the Pexels and Unsplash licenses. The sticker art is original to this site. The peelable stickers use the Sticker Peel component from React Bits (reactbits.dev).</p>
        </div>
        <ul className="credits-list">
          {photos.map((p) => (
            <li key={p.file} className="credits-item">
              <Image src={p.file} alt="" width={160} height={107} className="credits-thumb" />
              <div>
                <strong>{p.title}</strong>
                <p>
                  {p.by} ·{" "}
                  <a href={p.href} target="_blank" rel="noreferrer">
                    {p.source}
                  </a>{" "}
                  · {p.license}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
