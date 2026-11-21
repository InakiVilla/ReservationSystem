"use client";

import { useRef, type ReactNode } from "react";
import { useGSAP } from "@gsap/react";
import { gsap, MOTION_OK } from "./gsap";

const POOL = 8;
const SPAWN_EVERY = 120; // px of pointer travel between photos
const PHOTO_H = 150;

const optimized = (src: string) => `/_next/image?url=${encodeURIComponent(src)}&w=640&q=70`;

/**
 * M5. Moving the pointer over the facilities section drops photos that fall, bounce once and fade.
 * Pointer and fine-hover devices only, never under reduced motion. A pool of 8 images is reused.
 */
export default function GravityTrail({ images, children }: { images: string[]; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(`${MOTION_OK} and (hover: hover) and (pointer: fine)`, () => {
        const el = root.current!;
        const host = el.closest("section") ?? el;
        const pool = gsap.utils.toArray<HTMLImageElement>(".gravity-trail__img", el);
        let next = 0;
        let last: { x: number; y: number } | null = null;
        let travelled = 0;
        let preloaded = false;

        const drop = (x: number, y: number, height: number) => {
          const img = pool[next % pool.length];
          img.src = optimized(images[next % images.length]);
          next += 1;

          const width = 220;
          const startX = gsap.utils.clamp(0, Math.max(0, el.clientWidth - width), x - width / 2);
          const startY = gsap.utils.clamp(0, Math.max(0, height - PHOTO_H), y - PHOTO_H / 2);

          gsap.killTweensOf(img);
          gsap.set(img, { display: "block", x: startX, y: startY, scale: 0, opacity: 1, rotate: gsap.utils.random(-10, 10) });
          gsap
            .timeline({ onComplete: () => gsap.set(img, { display: "none" }) })
            .to(img, { scale: 1, duration: 0.25, ease: "back.out(2)" })
            .to(img, { y: Math.max(startY, height - PHOTO_H), duration: 1.1, ease: "bounce.out" }, "<")
            .to(img, { opacity: 0, duration: 0.3 });
        };

        const onMove = (event: PointerEvent) => {
          if (!preloaded) {
            preloaded = true;
            images.forEach((src) => {
              new Image().src = optimized(src);
            });
          }
          const box = el.getBoundingClientRect();
          const point = { x: event.clientX - box.left, y: event.clientY - box.top };
          if (last) travelled += Math.hypot(point.x - last.x, point.y - last.y);
          last = point;
          if (travelled < SPAWN_EVERY) return;
          travelled = 0;
          drop(point.x, point.y, box.height);
        };
        const onLeave = () => {
          last = null;
        };

        host.addEventListener("pointermove", onMove as EventListener);
        host.addEventListener("pointerleave", onLeave);
        return () => {
          host.removeEventListener("pointermove", onMove as EventListener);
          host.removeEventListener("pointerleave", onLeave);
          gsap.killTweensOf(pool);
          gsap.set(pool, { display: "none" });
        };
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <div className="gravity-trail" ref={root}>
      <div className="gravity-trail__layer" aria-hidden="true">
        {Array.from({ length: POOL }, (_, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={i} className="gravity-trail__img" alt="" aria-hidden="true" />
        ))}
      </div>
      {children}
    </div>
  );
}
