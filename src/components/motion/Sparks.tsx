"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import ClickSpark from "@/components/ClickSpark";

const QUERY = "(prefers-reduced-motion: reduce)";
const subscribe = (notify: () => void) => {
  const mq = window.matchMedia(QUERY);
  mq.addEventListener("change", notify);
  return () => mq.removeEventListener("change", notify);
};

/** M6. Marigold and ink star sparks on every click inside. Off under reduced motion. */
export default function Sparks({ children }: { children: ReactNode }) {
  const reduced = useSyncExternalStore(subscribe, () => window.matchMedia(QUERY).matches, () => false);

  return (
    <ClickSpark sparkColor={["#f5a93b", "#17171a"]} shape="star" sparkSize={12} disabled={reduced}>
      {children}
    </ClickSpark>
  );
}
