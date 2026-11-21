"use client";

import { useRef, type ReactNode } from "react";
import { useGSAP } from "@gsap/react";
import { gsap, MOTION_OK, ScrollTrigger } from "./gsap";

/**
 * M4. The facility cards bounce into their tilted fan on scroll, then straighten and
 * spread their neighbours on hover. It drives the existing .facility-card markup, and
 * the tilts come from the stylesheet, so each card ends up where CSS puts it.
 */
export default function FacilityFan({ children }: { children: ReactNode }) {
  const grid = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const el = grid.current!;
      const cards = gsap.utils.toArray<HTMLElement>(".facility-card", el);
      const mm = gsap.matchMedia();

      mm.add(`${MOTION_OK} and (min-width: 981px)`, () => {
        // Read each card's resting tilt before the entrance tween moves it.
        const base = cards.map((c) => ({
          y: gsap.getProperty(c, "y") as number,
          rotation: gsap.getProperty(c, "rotation") as number,
        }));
        el.classList.add("is-gsap");

        const rest = () =>
          cards.forEach((c, i) =>
            gsap.to(c, { x: 0, y: base[i].y, rotation: base[i].rotation, duration: 0.35, ease: "power3.out", overwrite: "auto" }),
          );
        const spread = (active: number) =>
          cards.forEach((c, i) =>
            gsap.to(c, {
              x: i === active ? 0 : i < active ? -16 : 16,
              y: i === active ? base[i].y - 10 : base[i].y,
              rotation: i === active ? 0 : base[i].rotation,
              duration: 0.35,
              ease: "power3.out",
              overwrite: "auto",
            }),
          );

        const cleanups: (() => void)[] = [];
        gsap.from(cards, {
          y: 80,
          scale: 0.6,
          opacity: 0,
          stagger: 0.08,
          ease: "elastic.out(1, 0.8)",
          duration: 1.2,
          scrollTrigger: { trigger: el, start: "top 75%", once: true },
          onComplete: () => {
            cards.forEach((c, i) => {
              const on = () => spread(i);
              c.addEventListener("pointerenter", on);
              c.addEventListener("focusin", on);
              c.addEventListener("pointerleave", rest);
              c.addEventListener("focusout", rest);
              cleanups.push(() => {
                c.removeEventListener("pointerenter", on);
                c.removeEventListener("focusin", on);
                c.removeEventListener("pointerleave", rest);
                c.removeEventListener("focusout", rest);
              });
            });
          },
        });

        return () => {
          cleanups.forEach((fn) => fn());
          el.classList.remove("is-gsap");
          gsap.set(cards, { clearProps: "all" });
        };
      });

      // Smaller screens: one fade-and-rise, then the stylesheet takes over again.
      mm.add(`${MOTION_OK} and (max-width: 980px)`, () => {
        gsap.from(cards, {
          y: 40,
          opacity: 0,
          stagger: 0.08,
          duration: 0.6,
          ease: "power3.out",
          scrollTrigger: { trigger: el, start: "top 85%", once: true },
          clearProps: "transform,opacity",
        });
        return () => gsap.set(cards, { clearProps: "all" });
      });

      return () => mm.revert();
    },
    { scope: grid },
  );

  // ScrollTrigger measures positions, so refresh once images and fonts settle.
  useGSAP(() => {
    const refresh = () => ScrollTrigger.refresh();
    window.addEventListener("load", refresh);
    return () => window.removeEventListener("load", refresh);
  });

  return (
    <div className="facility-grid" ref={grid}>
      {children}
    </div>
  );
}
