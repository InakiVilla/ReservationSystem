"use client";

import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import { Bodies, Body, Composite, Engine, Events, Mouse, MouseConstraint } from "matter-js";
import { facilityArt } from "@/lib/facility-art";
import { gsap, MOTION_OK, ScrollTrigger } from "./gsap";

const R = 44;

const BALLS = [
  { art: facilityArt.basketball, label: "basketball" },
  { art: facilityArt.volleyball, label: "volleyball" },
  { art: facilityArt.pickleball, label: "pickleball" },
  { art: facilityArt.football, label: "football" },
];

/**
 * M9. Four sport stickers drop in and pile up. Grab and throw them, or press Enter on one to toss it.
 * Without motion (or without JS) they sit in a static row, which is also the default markup.
 */
export default function BallPile({ height = 220 }: { height?: number }) {
  const root = useRef<HTMLDivElement>(null);
  const toss = useRef<((index: number) => void) | null>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const el = root.current!;
        const nodes = gsap.utils.toArray<HTMLElement>(".ball-pile__ball", el);
        el.classList.add("is-physics");

        const engine = Engine.create({ gravity: { x: 0, y: 1.2 } });
        const startWidth = el.clientWidth;
        const balls = nodes.map((_, i) =>
          Bodies.circle(startWidth * (0.2 + 0.2 * i), -R - i * 90, R, {
            restitution: 0.55,
            friction: 0.05,
            frictionAir: 0.012,
          }),
        );
        Composite.add(engine.world, balls);

        // Floor, side walls and a high ceiling, rebuilt whenever the container changes size.
        let walls: Body[] = [];
        const build = () => {
          Composite.remove(engine.world, walls);
          const w = el.clientWidth;
          const h = el.clientHeight;
          walls = [
            Bodies.rectangle(w / 2, h + 25, w + 400, 50, { isStatic: true }),
            Bodies.rectangle(-25, h / 2 - 300, 50, h + 800, { isStatic: true }),
            Bodies.rectangle(w + 25, h / 2 - 300, 50, h + 800, { isStatic: true }),
            Bodies.rectangle(w / 2, -500, w + 400, 50, { isStatic: true }),
          ];
          Composite.add(engine.world, walls);
          balls.forEach((ball) => {
            if (ball.position.x > w - R) Body.setPosition(ball, { x: Math.max(R, w - R), y: ball.position.y });
          });
        };
        build();
        const resize = new ResizeObserver(build);
        resize.observe(el);

        // Grab and throw with a mouse. Touch keeps normal page scrolling and uses tap-to-toss.
        let lastDrag = 0;
        let mouseConstraint: MouseConstraint | null = null;
        if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
          const mouse = Mouse.create(el);
          mouseConstraint = MouseConstraint.create(engine, {
            mouse,
            constraint: { stiffness: 0.2, render: { visible: false } },
          });
          Composite.add(engine.world, mouseConstraint);
          Events.on(mouseConstraint, "enddrag", () => {
            lastDrag = performance.now();
          });
        }

        toss.current = (index) => {
          // A click that ends a drag is not a toss.
          if (performance.now() - lastDrag < 120) return;
          Body.setVelocity(balls[index], { x: gsap.utils.random(-4, 4), y: -gsap.utils.random(14, 20) });
          Body.setAngularVelocity(balls[index], gsap.utils.random(-0.2, 0.2));
        };

        const sync = () =>
          nodes.forEach((node, i) => {
            const b = balls[i];
            node.style.transform = `translate3d(${b.position.x - R}px, ${b.position.y - R}px, 0) rotate(${b.angle}rad)`;
          });
        sync();

        // The engine only runs while the pile is on screen.
        let running = ScrollTrigger.isInViewport(el);
        const trigger = ScrollTrigger.create({
          trigger: el,
          start: "top bottom",
          end: "bottom top",
          onToggle: (self) => {
            running = self.isActive;
          },
        });
        const tick = (_time: number, deltaMs: number) => {
          if (!running) return;
          Engine.update(engine, Math.min(deltaMs, 32));
          sync();
        };
        gsap.ticker.add(tick);

        return () => {
          gsap.ticker.remove(tick);
          trigger.kill();
          resize.disconnect();
          toss.current = null;
          if (mouseConstraint) Events.off(mouseConstraint, "enddrag");
          Composite.clear(engine.world, false);
          Engine.clear(engine);
          el.classList.remove("is-physics");
          nodes.forEach((node) => (node.style.transform = ""));
        };
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <div ref={root} className="ball-pile" style={{ height }}>
      {BALLS.map((ball, i) => (
        <button
          key={ball.label}
          type="button"
          className="ball-pile__ball"
          aria-label={`Toss the ${ball.label}`}
          onClick={() => toss.current?.(i)}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={ball.art.src} alt="" draggable={false} />
        </button>
      ))}
    </div>
  );
}
