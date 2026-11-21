"use client";

import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import { gsap, MOTION_OK, SplitText } from "./gsap";

const LABEL = "Book your court.";

/**
 * M1. The poster drop: letters rise out of a mask, then "YOUR" settles from marigold to white.
 * When the drop ends the split is reverted, so the page is left with the original markup.
 */
export default function HeroHeadline({ id }: { id: string }) {
  const ref = useRef<HTMLHeadingElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const split = SplitText.create(ref.current!, {
          // Words stay unbreakable, and the mask keeps room for the heading's text-shadow.
          type: "chars,words",
          mask: "chars",
          maskClass: "hero-mask",
          onSplit(self) {
            ref.current?.setAttribute("aria-label", LABEL);
            gsap.from(
              self.chars.filter((char) => (char as HTMLElement).closest("em")),
              { color: "#f5a93b", stagger: 0.03, duration: 0.7, delay: 0.25 },
            );
            return gsap.from(self.chars, {
              yPercent: 110,
              scale: 0.6,
              rotate: () => gsap.utils.random(-12, 12),
              stagger: 0.03,
              ease: "back.out(2)",
              duration: 0.7,
              onComplete: () => self.revert(),
            });
          },
        });
        return () => split.revert();
      });
      return () => mm.revert();
    },
    { scope: ref },
  );

  return (
    <h1 id={id} ref={ref} aria-label={LABEL}>
      BOOK
      <br />
      <em>YOUR</em> COURT.
    </h1>
  );
}
