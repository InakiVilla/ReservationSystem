"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { gsap, MOTION_OK } from "./gsap";
import { coverOut, registerCover } from "./transition";

/**
 * M10. A marigold panel with an ink edge wipes up on route change, then the new page's
 * [data-reveal] elements rise in. Skipped under reduced motion.
 */
export default function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const cover = useRef<HTMLDivElement>(null);
  const previous = useRef(pathname);

  useEffect(() => {
    registerCover(cover.current);
    return () => registerCover(null);
  }, []);

  useEffect(() => {
    if (previous.current === pathname) return;
    previous.current = pathname;
    if (!window.matchMedia(MOTION_OK).matches) return;

    coverOut();
    const ctx = gsap.context(() => {
      gsap.from("[data-reveal]", { y: 24, opacity: 0, stagger: 0.06, duration: 0.6, ease: "power3.out", delay: 0.25 });
    });
    return () => ctx.revert();
  }, [pathname]);

  return (
    <>
      {children}
      <div ref={cover} className="page-cover" data-transition-cover aria-hidden="true" />
    </>
  );
}
