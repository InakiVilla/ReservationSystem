"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { ballPhotos } from "@/lib/facility-art";
import { createBallWorld, drag, grab, isAtRest, positions, release, resize, step, syncDock, toss, type BallWorld } from "@/lib/ball-world";
import { gsap, MOTION_OK } from "./gsap";

const R = 44;
const rand = (min: number, max: number) => min + Math.random() * (max - min);

/**
 * M9. Four real balls that rest in the dock (`#dockId`) and can be grabbed and thrown anywhere on
 * the page. One physics world, ticking only while something moves. Reduced motion: renders
 * nothing, so the dock's static row stays.
 */
export default function BallLayer({ dockId }: { dockId: string }) {
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  // Live only in the browser, with motion allowed and a dock on the page.
  const live = useSyncExternalStore(
    () => () => {},
    () => window.matchMedia(MOTION_OK).matches && !!document.getElementById(dockId),
    () => false,
  );

  useEffect(() => {
    if (!live) return;
    const dock = document.getElementById(dockId)!;
    const rect = dock.getBoundingClientRect();
    const world: BallWorld = createBallWorld({
      width: innerWidth,
      height: innerHeight,
      dockTop: rect.top,
      dockHeight: rect.height,
      radius: R,
      count: ballPhotos.length,
    });
    dock.classList.add("ball-dock--live");

    const sync = () =>
      positions(world).forEach((p, i) => {
        const el = buttons.current[i];
        if (el) el.style.transform = `translate3d(${p.x - R}px, ${p.y - R}px, 0) rotate(${p.angle}rad)`;
      });

    let ticking = false;
    const tick = (_t: number, deltaMs: number) => {
      step(world, deltaMs);
      sync();
      if (isAtRest(world)) {
        gsap.ticker.remove(tick);
        ticking = false;
      }
    };
    const wake = () => {
      if (ticking) return;
      ticking = true;
      gsap.ticker.add(tick);
    };
    sync();
    wake();

    // Always read the dock's live position; never trust a cached scroll delta.
    const follow = () => {
      syncDock(world, dock.getBoundingClientRect().top);
      sync();
      wake();
    };
    const onResize = () => {
      resize(world, innerWidth, innerHeight, dock.getBoundingClientRect().top);
      sync();
      wake();
    };
    window.addEventListener("scroll", follow, { passive: true });
    window.addEventListener("resize", onResize);
    const bodyResize = new ResizeObserver(follow);
    bodyResize.observe(document.body);

    const cleanups = buttons.current.flatMap((el, i) => {
      if (!el) return [];
      let down: { t: number; x: number; y: number } | null = null;
      const onDown = (e: PointerEvent) => {
        el.setPointerCapture(e.pointerId);
        down = { t: performance.now(), x: e.clientX, y: e.clientY };
        grab(world, i, e.clientX, e.clientY);
        wake();
      };
      const onMove = (e: PointerEvent) => {
        if (!down) return;
        drag(world, e.clientX, e.clientY);
        wake();
      };
      const onUp = (e: PointerEvent) => {
        if (!down) return;
        const tap = performance.now() - down.t < 250 && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6;
        down = null;
        release(world);
        if (tap) toss(world, i, rand(-4, 4), -rand(14, 20));
        wake();
      };
      // Enter or Space on the focused button: a click with no pointer (detail 0).
      const onClick = (e: MouseEvent) => {
        if (e.detail !== 0) return;
        toss(world, i, rand(-4, 4), -rand(14, 20));
        wake();
      };
      el.addEventListener("pointerdown", onDown);
      el.addEventListener("pointermove", onMove);
      el.addEventListener("pointerup", onUp);
      el.addEventListener("pointercancel", onUp);
      el.addEventListener("click", onClick);
      return [
        () => {
          el.removeEventListener("pointerdown", onDown);
          el.removeEventListener("pointermove", onMove);
          el.removeEventListener("pointerup", onUp);
          el.removeEventListener("pointercancel", onUp);
          el.removeEventListener("click", onClick);
        },
      ];
    });

    return () => {
      gsap.ticker.remove(tick);
      cleanups.forEach((c) => c());
      window.removeEventListener("scroll", follow);
      window.removeEventListener("resize", onResize);
      bodyResize.disconnect();
      dock.classList.remove("ball-dock--live");
    };
  }, [live, dockId]);

  if (!live) return null;
  return createPortal(
    <div className="ball-layer">
      {ballPhotos.map((ball, i) => (
        <button
          key={ball.group}
          type="button"
          className="ball"
          aria-label={`Toss the ${ball.label}`}
          ref={(el) => {
            buttons.current[i] = el;
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={ball.src} alt="" draggable={false} />
        </button>
      ))}
    </div>,
    document.body,
  );
}
