"use client";

import { gsap } from "./gsap";

/** Where the booking page draws its cutout (keep in step with .court-aside in shop.css). */
export function bookingCut(img: HTMLImageElement) {
  const phone = innerWidth <= 720;
  const w = phone ? Math.min(innerWidth * 0.66, innerHeight * 0.34) : Math.min(innerWidth * 0.42, innerHeight * 0.6);
  const h = w * (img.naturalHeight / img.naturalWidth || 1);
  const cx = phone ? innerWidth / 2 : innerWidth * 0.4 * 0.4;
  const cy = phone ? 72 + innerHeight * 0.54 * 0.74 : 72 + (innerHeight - 72) * 0.72;
  return { left: cx - w / 2, top: cy - h / 2, width: w };
}

export const fullScreen = () => ({ left: 0, top: 0, width: innerWidth, height: innerHeight });

/** A fixed layer in the panel's court color plus a copy of its cutout, placed over the panel. */
export function courtLayer(panel: HTMLElement) {
  const img = panel.querySelector<HTMLImageElement>(".panel__cut img")!;
  const grow = Object.assign(document.createElement("div"), { className: "grow" });
  grow.dataset.court = panel.dataset.court;
  const cut = Object.assign(document.createElement("img"), { className: "grow-cut", src: img.src, alt: "" });
  document.body.append(grow, cut);
  const r = panel.getBoundingClientRect();
  const c = img.getBoundingClientRect();
  return {
    grow,
    cut,
    img,
    panelBox: { left: r.left, top: r.top, width: r.width, height: r.height },
    cutBox: { left: c.left, top: c.top, width: c.width },
  };
}

/** The booking page calls this once it has painted: the grow layer fades into it. */
export function clearGrow() {
  const layers = document.querySelectorAll(".grow, .grow-cut");
  if (layers.length) gsap.to(layers, { autoAlpha: 0, duration: 0.35, ease: "power2.out", onComplete: () => layers.forEach((l) => l.remove()) });
}

// The court the visitor just left, so home can shrink the page back into its panel.
// shortcut: a 4 s window instead of real history tracking; upgrade if routes between booking and home grow.
let leftCourt: { court: string; at: number } | null = null;
export const markLeftCourt = (court: string) => (leftCourt = { court, at: Date.now() });
export function takeLeftCourt() {
  const hit = leftCourt && Date.now() - leftCourt.at < 4000 ? leftCourt.court : null;
  leftCourt = null;
  return hit;
}
