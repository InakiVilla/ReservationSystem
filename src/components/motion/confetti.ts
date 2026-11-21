import { gsap, MOTION_OK } from "./gsap";

const COLORS = ["#f5a93b", "#5b7fe8", "#17171a", "#fffbf2"];
const PIECES = 60;

/**
 * M7. One burst of confetti from the middle of `origin`, following the GSAP "Flair confetti"
 * pen. Call it once, after something succeeded. It does nothing under reduced motion.
 */
export function fireConfetti(origin: HTMLElement): void {
  if (typeof window === "undefined" || !window.matchMedia(MOTION_OK).matches) return;

  const box = origin.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;

  for (let i = 0; i < PIECES; i++) {
    const piece = document.createElement("span");
    const round = i % 3 === 0;
    Object.assign(piece.style, {
      position: "fixed",
      left: `${x}px`,
      top: `${y}px`,
      width: round ? "8px" : "8px",
      height: round ? "8px" : "12px",
      borderRadius: round ? "50%" : "1px",
      background: COLORS[i % COLORS.length],
      border: "1px solid #17171a",
      pointerEvents: "none",
      zIndex: "9999",
    });
    piece.setAttribute("aria-hidden", "true");
    document.body.appendChild(piece);

    gsap.to(piece, {
      physics2D: {
        velocity: gsap.utils.random(250, 650),
        angle: gsap.utils.random(220, 320),
        gravity: 800,
      },
      rotation: gsap.utils.random(-720, 720),
      duration: 2.2,
      ease: "none",
      onComplete: () => piece.remove(),
    });
  }
}
