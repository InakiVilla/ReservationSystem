import { gsap } from "./gsap";

// Shared between TransitionLink (starts the wipe) and PageTransition (finishes it on the new page).
const BALLS = ["/balls/basketball-hero.webp", "/balls/volleyball-hero.webp", "/balls/pickleball-ball-hero.webp"];
let cover: HTMLElement | null = null;
let covered = false;
let safety: ReturnType<typeof setTimeout> | undefined;

export function registerCover(el: HTMLElement | null) {
  cover = el;
  if (el) gsap.set(el, { y: 0, yPercent: 100 });
}

export const isCovered = () => covered;

/** Wipes the ink panel up over the page. Resolves once the screen is covered. */
export function coverIn(): Promise<void> {
  if (!cover || covered) return Promise.resolve();
  const el = cover;
  // A different ball each time the cover runs.
  const ball = el.querySelector<HTMLImageElement>(".page-cover__ball");
  if (ball) ball.src = BALLS[Math.floor(Math.random() * BALLS.length)];
  return new Promise((resolve) => {
    gsap.set(el, { visibility: "visible" });
    gsap.to(el, {
      yPercent: 0,
      duration: 0.6,
      ease: "expo.inOut",
      onComplete: () => {
        covered = true;
        // If the route never changes, do not leave the site covered.
        safety = setTimeout(coverOut, 5000);
        resolve();
      },
    });
  });
}

/** Wipes the panel away upward, revealing the new page. */
export function coverOut() {
  if (!cover || !covered) return;
  clearTimeout(safety);
  covered = false;
  const el = cover;
  gsap.to(el, {
    yPercent: -100,
    duration: 0.6,
    ease: "expo.inOut",
    onComplete: () => {
      gsap.set(el, { yPercent: 100, visibility: "hidden" });
    },
  });
}
