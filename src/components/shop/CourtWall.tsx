"use client";

import { useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useGSAP } from "@gsap/react";
import { ArrowRight } from "lucide-react";
import { gsap, MOTION_OK } from "@/components/motion/gsap";
import { bookingCut, courtLayer, fullScreen, takeLeftCourt } from "@/components/motion/court-grow";
import { openLabel, type CardSummary, type FacilityGroup } from "@/lib/facility-summary";
import { useSessionUser } from "@/components/session-provider";

const CUT: Record<FacilityGroup, string> = {
  basketball: "/balls/basketball-hero.webp",
  volleyball: "/balls/volleyball-hero.webp",
  pickleball: "/balls/paddle-hero.webp",
  football: "/balls/soccer.webp",
};
const TITLE: Record<FacilityGroup, string> = { basketball: "Basketball", volleyball: "Volleyball", pickleball: "Pickleball", football: "Football" };

function Rate({ label }: { label: string }) {
  if (label === "Free") return <><strong>Free</strong> for students and staff</>;
  const [amount] = label.split(" / ");
  return label.startsWith("₱") ? <><strong>{amount}</strong> per 2-hour block</> : <>{label}</>;
}

/** The wall: one saturated field per court. A panel grows into its booking page. */
export default function CourtWall({ cards }: { cards: CardSummary[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const backRef = useRef<string | null | undefined>(undefined); // read once; effects may run twice in dev
  const router = useRouter();
  const user = useSessionUser(); // guests are sent to sign in, so the grow would cut to a login page: they get the plain page loader

  useGSAP(
    () => {
      const wall = ref.current!;
      const panels = gsap.utils.toArray<HTMLElement>(".panel", wall);
      if (backRef.current === undefined) backRef.current = takeLeftCourt();
      const back = backRef.current;
      const mm = gsap.matchMedia();

      mm.add(MOTION_OK, () => {
        panels.forEach((panel, i) => {
          if (!back) {
            const st = { trigger: wall, start: "top 75%" };
            gsap.from(panel.querySelector(".panel__cut img"), { x: i % 2 ? 180 : -180, rotation: i % 2 ? 18 : -18, duration: 1.3, ease: "expo.out", delay: i * 0.08, scrollTrigger: st });
            gsap.from(panel.querySelector(".panel__bar"), { y: 40, autoAlpha: 0, duration: 1, ease: "power4.out", delay: 0.25 + i * 0.08, scrollTrigger: st });
          }
          gsap.to(panel.querySelector(".panel__cut"), { y: -40, ease: "none", scrollTrigger: { trigger: panel, start: "top bottom", end: "bottom top", scrub: true } });
        });

        // Back from a court page: start full screen in that court's color and shrink into its panel.
        const panel = back && wall.querySelector<HTMLElement>(`a.panel[data-court="${back}"]`);
        if (panel) {
          window.scrollTo({ top: wall.getBoundingClientRect().top + window.scrollY - 68, behavior: "instant" });
          const layer = courtLayer(panel);
          const run = () => {
            gsap.set(layer.grow, fullScreen());
            gsap.set(layer.cut, bookingCut(layer.img));
            gsap
              .timeline({
                defaults: { duration: 0.85, ease: "expo.inOut" },
                onComplete: () => {
                  layer.grow.remove();
                  layer.cut.remove();
                },
              })
              .to(layer.grow, layer.panelBox, 0)
              .fromTo(layer.cut, { rotation: 0 }, { ...layer.cutBox, rotation: -360 }, 0);
          };
          if (layer.img.complete) run();
          else layer.img.addEventListener("load", run, { once: true });
          return () => {
            layer.grow.remove();
            layer.cut.remove();
          };
        }
      });
      return () => mm.revert();
    },
    { scope: ref },
  );

  // Panel to page: the panel fills the screen, then the booking page takes over under it.
  const grow = (event: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (!user || event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    if (!window.matchMedia(MOTION_OK).matches) return;
    event.preventDefault();
    const panel = event.currentTarget;
    const { grow, cut, img, panelBox, cutBox } = courtLayer(panel);
    gsap.set(grow, panelBox);
    gsap.set(cut, cutBox);
    router.prefetch(href);
    gsap
      .timeline({ defaults: { duration: 0.85, ease: "expo.inOut" }, onComplete: () => router.push(href, { scroll: true }) })
      .to(grow, fullScreen())
      .to(cut, { ...bookingCut(img), rotation: 360 }, 0); // a full spin on the way in, reversed on the way back
  };

  return (
    <div className="wall" ref={ref}>
      {cards.map((card) => {
        const inner = (
          <>
            <h3 className="display">{TITLE[card.group]}</h3>
            <p className="panel__facts">
              {card.location}
              <br />
              <Rate label={card.rateLabel} />
            </p>
            <span className="panel__cut" aria-hidden="true">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={CUT[card.group]} alt="" />
            </span>
          </>
        );
        if (!card.href)
          return (
            <div key={card.group} className="panel" data-court={card.group} aria-disabled="true">
              {inner}
              <span className="panel__bar">Ask facility staff to book</span>
            </div>
          );
        const open = card.openToday;
        return (
          <Link
            key={card.group}
            className="panel"
            data-court={card.group}
            href={card.href}
            data-own-motion={user ? true : undefined}
            onClick={(e) => grow(e, card.href!)}
            aria-label={`${TITLE[card.group]}, ${openLabel(open, card.overToday)}. Book`}
          >
            {inner}
            <span className="panel__bar">
              {open > 0 ? <span><b>{open}</b>open today</span> : <span>{openLabel(open, card.overToday)}</span>}
              <ArrowRight className="icon" strokeWidth={2.4} aria-hidden="true" />
            </span>
          </Link>
        );
      })}
    </div>
  );
}
