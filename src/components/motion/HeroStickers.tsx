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

/**
 * M2. Peelable, draggable hero stickers. Positions come from the existing CSS, so the hero looks the same.
 * Fine pointers: the plain <img>s start transparent (CSS) and the WebGL stickers peel on, one by one,
 * after the headline drop. Everywhere else (touch, no WebGL, import failure) the imgs are revealed.
 */
export default function HeroStickers({ stickers }: { stickers: Sticker[] }) {
  const imgs = useRef<(HTMLImageElement | null)[]>([]);
  const [placed, setPlaced] = useState<Placed[]>([]);

  useEffect(() => {
    const mm = gsap.matchMedia();

    // Mouse and trackpad only. Touch and reduced motion keep the static stickers.
    mm.add(`${MOTION_OK} and (hover: hover) and (pointer: fine)`, () => {
      const hero = imgs.current.find(Boolean)?.closest(".hero-poster") ?? null;
      const reveal = () => hero?.classList.add("hero-poster--plain");
      if (!hasWebGL2()) {
        reveal();
        return () => hero?.classList.remove("hero-poster--plain");
      }

      let cancelled = false;
      let started = false;
      const timers: ReturnType<typeof setTimeout>[] = [];

      const start = () => {
        if (started || cancelled) return;
        started = true;
        // The imgs are laid out (only transparent), so they can be measured now.
        import("@/components/StickerPeel")
          .then(() => {
            if (cancelled) return;
            const measured = imgs.current.flatMap((img, i): Placed[] => {
              const heroEl = img?.offsetParent as HTMLElement | null;
              if (!img || !heroEl) return [];
              return [
                {
                  key: stickers[i].key,
                  width: img.offsetWidth,
                  // StickerPeel positions are offsets from the middle of its parent, the hero.
                  x: img.offsetLeft + img.offsetWidth / 2 - heroEl.clientWidth / 2,
                  y: img.offsetTop + img.offsetHeight / 2 - heroEl.clientHeight / 2,
                },
              ];
            });
            measured.forEach((p, n) => timers.push(setTimeout(() => setPlaced((prev) => [...prev, p]), n * 600)));
          })
          .catch(reveal);
      };

      window.addEventListener("hero:headline-done", start, { once: true });
      timers.push(setTimeout(start, 2500));

      return () => {
        cancelled = true;
        window.removeEventListener("hero:headline-done", start);
        timers.forEach(clearTimeout);
        hero?.classList.remove("hero-poster--plain");
        setPlaced([]);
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
          className={`hero-sticker ${s.className}`}
          src={s.src}
          alt={s.alt}
        />
      ))}
      {placed.map((p) => {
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
            intro
            dpr={1}
            initialPosition={{ x: p.x, y: p.y }}
          />
        );
      })}
    </>
  );
}
