"use client";

import type { ReactNode } from "react";
import { ReactLenis } from "lenis/react";

export default function SmoothScroll({ children }: { children: ReactNode }) {
  return (
    <ReactLenis
      root
      options={{
        lerp: 0.08,
        wheelMultiplier: 0.9,
        smoothWheel: true,
        respectReducedMotion: false,
        anchors: { offset: 92 },
      }}
    >
      {children}
    </ReactLenis>
  );
}
