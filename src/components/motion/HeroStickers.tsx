"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { gsap, MOTION_OK } from "./gsap";

// WebGL, so it is loaded in the browser only. Until then, and wherever it can't run,
// the plain <img> stickers stay in place.
const StickerPeel = dynamic(() => import("@/components/StickerPeel"), { ssr: false });

type Sticker = {
  key: "basketball" | "volleyball" | "pickleball" | "football";
  src: string;
  alt: string;
  /** The existing .hero-sticker--* class, which owns the position and size. */
  className: string;
};

type Placed = { key: Sticker["key"]; x: number; y: number; width: number };

// The rotations the stylesheet already gives each sticker.
const ROTATE: Record<Sticker["key"], number> = { basketball: -5, volleyball: 9, pickleball: 18, football: -8 };

const hasWebGL2 = () => Boolean(document.createElement("canvas").getContext("webgl2"));

/** M2. Peelable, draggable hero stickers. Positions come from the existing CSS, so the hero looks the same. */
export default function HeroStickers({ stickers }: { stickers: Sticker[] }) {
  const imgs = useRef<(HTMLImageElement | null)[]>([]);
  const [placed, setPlaced] = useState<Placed[] | null>(null);
  const [swapped, setSwapped] = useState(false);

  useEffect(() => {
    const mm = gsap.matchMedia();
    let timer: ReturnType<typeof setTimeout> | undefined;

    // Mouse and trackpad only. Touch and reduced motion keep the static stickers.
    mm.add(`${MOTION_OK} and (hover: hover) and (pointer: fine)`, () => {
      if (!hasWebGL2()) return;
      let cancelled = false;

      // The plain <img> only steps aside once the WebGL component has actually loaded. If the
      // chunk fails or is slow, the static stickers stay exactly where they are.
      import("@/components/StickerPeel")
        .then(() => {
          if (cancelled) return;
          const measured = imgs.current.flatMap((img, i): Placed[] => {
            const hero = img?.offsetParent as HTMLElement | null;
            if (!img || !hero) return [];
            return [
              {
                key: stickers[i].key,
                width: img.offsetWidth,
                // StickerPeel positions are offsets from the middle of its parent, the hero.
                x: img.offsetLeft + img.offsetWidth / 2 - hero.clientWidth / 2,
                y: img.offsetTop + img.offsetHeight / 2 - hero.clientHeight / 2,
              },
            ];
          });
          setPlaced(measured);
          // Give WebGL a moment to draw before the plain image steps aside.
          timer = setTimeout(() => setSwapped(true), 350);
        })
        .catch(() => {});

      return () => {
        cancelled = true;
        clearTimeout(timer);
        setSwapped(false);
        setPlaced(null);
      };
    });

    return () => mm.revert();
  }, [stickers]);

  return (
    <>
      {stickers.map((s, i) => (
        <img
          key={s.key}
          ref={(el) => {
            imgs.current[i] = el;
          }}
          className={`hero-sticker ${s.className}${swapped ? " hero-sticker--swapped" : ""}`}
          src={s.src}
          alt={s.alt}
        />
      ))}
      {placed?.map((p) => {
        const sticker = stickers.find((s) => s.key === p.key)!;
        return (
          <StickerPeel
            key={p.key}
            className="hero-peel"
            role="img"
            aria-label={sticker.alt}
            imageSrc={sticker.src}
            width={p.width}
            rotate={ROTATE[p.key]}
            finish="gloss"
            draggable
            intro={false}
            initialPosition={{ x: p.x, y: p.y }}
          />
        );
      })}
    </>
  );
}
