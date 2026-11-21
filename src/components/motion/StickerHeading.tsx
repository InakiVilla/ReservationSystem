"use client";

import { useRef, useState, type ReactNode } from "react";
import type { StaticImageData } from "next/image";
import { gsap, MOTION_OK } from "./gsap";

/** M3. Click or press Enter on the heading to pop the next sport sticker in beside it. */
export default function StickerHeading({ children, stickers }: { children: ReactNode; stickers: StaticImageData[] }) {
  const [index, setIndex] = useState(0);
  const img = useRef<HTMLImageElement>(null);
  const busy = useRef(false);

  const showNext = () => {
    if (busy.current || stickers.length < 2) return;
    const target = (index + 1) % stickers.length;
    const el = img.current;

    // Reduced motion swaps the sticker with no tween.
    if (!el || !window.matchMedia(MOTION_OK).matches) {
      setIndex(target);
      return;
    }

    busy.current = true;
    gsap.to(el, {
      scale: 0,
      duration: 0.2,
      ease: "power2.in",
      onComplete: () => {
        setIndex(target);
        gsap.fromTo(
          el,
          { scale: 0, rotate: -20 },
          {
            scale: 1,
            rotate: gsap.utils.random(-10, 10),
            duration: 1,
            ease: "elastic.out(1.2, 0.8)",
            onComplete: () => {
              busy.current = false;
            },
          },
        );
      },
    });
  };

  return (
    <button type="button" className="sticker-heading" onClick={showNext}>
      {children}
      <span className="sr-only"> (show another sport)</span>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img ref={img} className="sticker-heading__img" src={stickers[index].src} alt="" />
    </button>
  );
}
