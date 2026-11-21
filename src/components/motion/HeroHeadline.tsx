"use client";

import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import { gsap, MOTION_OK, SplitText } from "./gsap";

const LABEL = "Book your court";

/** Sequencing contract: the hero's stickers (and anything else) wait for this window event. */
const DONE = "hero:headline-done";

/**
 * M1. The poster drop: each line of the headline rises out of its mask in one piece, so the
 * outline never overlaps a neighbouring letter. When the drop ends the split is reverted, the
 * page is left with the original markup, and `hero:headline-done` fires.
 */
export default function HeroHeadline({ id }: { id: string }) {
  const ref = useRef<HTMLHeadingElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const split = SplitText.create(ref.current!, {
          type: "words,lines",
          mask: "lines",
          maskClass: "hero-mask",
          onSplit(self) {
            ref.current?.setAttribute("aria-label", LABEL);
            return gsap.from(self.words, {
              yPercent: 105,
              rotate: 4,
              stagger: 0.08,
              duration: 0.8,
              ease: "power4.out",
              onComplete: () => {
                self.revert();
                window.dispatchEvent(new Event(DONE));
              },
            });
          },
        });
        return () => split.revert();
      });
      // Reduced motion: there is no drop, so the hero is "done" at once.
      mm.add("(prefers-reduced-motion: reduce)", () => {
        window.dispatchEvent(new Event(DONE));
      });
      return () => mm.revert();
    },
    { scope: ref },
  );

  return (
    <h1 id={id} ref={ref} aria-label={LABEL}>
      BOOK
      <br />
      <em>YOUR</em> COURT
    </h1>
  );
}
