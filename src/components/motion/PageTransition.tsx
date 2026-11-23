"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { gsap, MOTION_OK } from "./gsap";
import { coverIn, coverOut, registerCover } from "./transition";

/**
 * The hero-blue cover with a spinning ball wipes up on every route change, then the new page's
 * [data-reveal] elements rise in. Any plain click on an internal link plays it, so every page gets
 * the same loader; links that animate their own way (court panels, booking's back link) call
 * preventDefault first and are left alone. Skipped under reduced motion.
 */
export default function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const cover = useRef<HTMLDivElement>(null);
  const previous = useRef(pathname);

  useEffect(() => {
    registerCover(cover.current);
    return () => registerCover(null);
  }, []);

  useEffect(() => {
    // Capture phase: next/link cancels the click in its own handler, so a bubbling listener would never see it.
    const onClick = async (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const a = (event.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target || a.hasAttribute("download") || a.closest("[data-own-motion], [role=dialog]")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname === location.pathname) return; // another site, or a hash on this page
      if (!window.matchMedia(MOTION_OK).matches) return;
      event.preventDefault();
      event.stopPropagation();
      await coverIn();
      router.push(url.pathname + url.search + url.hash);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [router]);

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
      <div ref={cover} className="page-cover" data-transition-cover aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="page-cover__ball" src="/balls/basketball-hero.webp" alt="" />
      </div>
    </>
  );
}
