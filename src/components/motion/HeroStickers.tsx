type Sticker = {
  key: "basketball" | "volleyball" | "pickleball" | "football";
  src: string;
  alt: string;
  /** The .hero-sticker--* class, which owns the position and size. */
  className: string;
};

/** The hero's four stickers. Static images; the stylesheet gives each its position and arrival. */
export default function HeroStickers({ stickers }: { stickers: Sticker[] }) {
  return (
    <>
      {stickers.map((s) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={s.key} className={`hero-sticker ${s.className}`} src={s.src} alt={s.alt} />
      ))}
    </>
  );
}
