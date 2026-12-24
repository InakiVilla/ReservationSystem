"use client";

import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import { gsap, MOTION_OK, SplitText } from "./gsap";

/**
 * M8. On hover or focus the letters roll up to a duplicate face, starting from the
 * side the pointer came in on. The label stays one accessible string.
 */
export default function TextRoll({ children }: { children: string }) {
  const root = useRef<HTMLSpanElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(`${MOTION_OK} and (hover: hover)`, () => {
        const el = root.current!;
        const [face, clone] = Array.from(el.querySelectorAll<HTMLElement>(".text-roll__face"));
        const splits = [face, clone].map((f) => SplitText.create(f, { type: "chars,words", aria: "none" }));
        gsap.set(splits[1].chars, { yPercent: 100 });
        el.classList.add("text-roll--ready");

        const roll = (from: "start" | "end", up: boolean) => {
          const stagger = { each: 0.015, from };
          gsap.to(splits[0].chars, { yPercent: up ? -100 : 0, stagger, duration: 0.4, ease: "power3.out", overwrite: "auto" });
          gsap.to(splits[1].chars, { yPercent: up ? 0 : 100, stagger, duration: 0.4, ease: "power3.out", overwrite: "auto" });
        };
        const side = (event: Event): "start" | "end" => {
          if (!(event instanceof PointerEvent)) return "start";
          const box = el.getBoundingClientRect();
          return event.clientX < box.left + box.width / 2 ? "start" : "end";
        };

        const target = el.closest("a, button") ?? el;
        const enter = (e: Event) => roll(side(e), true);
        const leave = (e: Event) => roll(side(e), false);
        target.addEventListener("pointerenter", enter);
        target.addEventListener("pointerleave", leave);
        target.addEventListener("focus", enter);
        target.addEventListener("blur", leave);

        return () => {
          target.removeEventListener("pointerenter", enter);
          target.removeEventListener("pointerleave", leave);
          target.removeEventListener("focus", enter);
          target.removeEventListener("blur", leave);
          el.classList.remove("text-roll--ready");
          splits.forEach((s) => s.revert());
        };
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <span ref={root} className="text-roll">
      {/* aria-label on a role-less span is ignored, so the link would have no name: give it real text. */}
      <span className="sr-only">{children}</span>
      <span className="text-roll__face" aria-hidden="true">
        {children}
      </span>
      <span className="text-roll__face text-roll__face--clone" aria-hidden="true">
        {children}
      </span>
    </span>
  );
}
