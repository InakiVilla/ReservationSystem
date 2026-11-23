"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { ReactLenis, useLenis, type LenisRef } from "lenis/react";
import { gsap, ScrollTrigger } from "./gsap";

function ScrollTriggerSync() {
  // Lenis owns the scroll position, so ScrollTrigger has to be told whenever it moves.
  useLenis(() => ScrollTrigger.update());
  return null;
}

export default function SmoothScroll({ children }: { children: ReactNode }) {
  const lenisRef = useRef<LenisRef>(null);

  // GSAP's ticker drives Lenis, so both share one frame loop.
  useEffect(() => {
    const raf = (time: number) => lenisRef.current?.lenis?.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);
    return () => gsap.ticker.remove(raf);
  }, []);

  return (
    <ReactLenis
      root
      ref={lenisRef}
      options={{
        autoRaf: false,
        lerp: 0.08,
        wheelMultiplier: 0.9,
        smoothWheel: true,
        respectReducedMotion: true,
        anchors: { offset: -68 },
      }}
    >
      <ScrollTriggerSync />
      {children}
    </ReactLenis>
  );
}
