"use client";

import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import { ArrowRight, ChevronRight } from "lucide-react";
import Link from "@/components/motion/TransitionLink";
import { gsap, MOTION_OK, SplitText } from "./gsap";

/** Sequencing contract: fires when the intro ends (or at once with reduced motion). */
const DONE = "hero:headline-done";

// Each ball flies in from its own corner: (x, y) start offset in viewport units, plus a spin.
const BALLS = [
  { key: "basketball", src: "/balls/basketball-hero.webp", from: ["-55vw", "-60vh"], spin: -160 },
  { key: "pball", src: "/balls/pickleball-ball-hero.webp", from: ["55vw", "-60vh"], spin: 120 },
  { key: "paddle", src: "/balls/paddle-hero.webp", from: ["-55vw", "60vh"], spin: -90 },
  { key: "volleyball", src: "/balls/volleyball-hero.webp", from: ["55vw", "60vh"], spin: 180 },
] as const;

export default function HeroCourt() {
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const root = ref.current!;
      const header = document.querySelector<HTMLElement>(".site-header");
      const mm = gsap.matchMedia();

      mm.add(MOTION_OK, () => {
        const balls = gsap.utils.toArray<HTMLElement>(".hero-court__ball", root);
        const split = SplitText.create(".hero-court__title", { type: "chars,words", mask: "words" });
        root.dataset.intro = "run"; // CSS stops hiding things; the from() tweens below own them now

        const tl = gsap.timeline({
          defaults: { ease: "power4.out" },
          onComplete: () => {
            split.revert();
            window.dispatchEvent(new Event(DONE));
          },
        });

        tl.from(balls, {
          x: (i) => BALLS[i].from[0],
          y: (i) => BALLS[i].from[1],
          rotation: (i) => BALLS[i].spin,
          scale: 0.5,
          duration: 1.6,
          stagger: 0.12,
          ease: "expo.out",
        })
          .from(split.chars, { yPercent: 120, rotation: 6, duration: 1.1, stagger: 0.035 }, 0.55)
          .from(".hero-court__actions", { y: 24, autoAlpha: 0, duration: 0.9 }, "-=0.5")
          .to(header, { opacity: 1, duration: 1.6, ease: "power2.out" }, "-=0.2");

        // Idle drift once the balls land, so the poster keeps breathing.
        balls.forEach((ball, i) => {
          gsap.to(ball.firstElementChild, {
            y: i % 2 ? 14 : -14,
            rotation: i % 2 ? -3 : 3,
            duration: 3.2 + i * 0.4,
            ease: "sine.inOut",
            repeat: -1,
            yoyo: true,
            delay: 1.8,
          });
        });

        return () => {
          split.revert();
          if (header) gsap.set(header, { clearProps: "opacity" });
        };
      });

      mm.add("(prefers-reduced-motion: reduce)", () => {
        window.dispatchEvent(new Event(DONE));
      });
      return () => mm.revert();
    },
    { scope: ref },
  );

  return (
    <section ref={ref} className="hero-court" data-intro="pending" aria-labelledby="hero-heading">
      {BALLS.map((b) => (
        <span key={b.key} className={`hero-court__ball hero-court__ball--${b.key}`} aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={b.src} alt="" />
        </span>
      ))}
      <div className="hero-court__content">
        <h1 id="hero-heading" className="hero-court__title" aria-label="Book Your Court">
          Book Your
          <br />
          Court
        </h1>
        <div className="hero-court__actions hero-actions">
          <a className="ink-button ink-button--hero" href="#facilities">
            Find a court <ArrowRight size={18} strokeWidth={3} />
          </a>
          <Link href="/passes" className="hero-text-link">
            See my bookings <ChevronRight size={17} strokeWidth={3} />
          </Link>
        </div>
      </div>
    </section>
  );
}
