import { Bodies, Body, Composite, Constraint, Engine } from "matter-js";

/**
 * Pure physics for the page-wide balls. Coordinates are viewport pixels; velocities are matter
 * units (px per 16.67 ms step). No DOM here, so Vitest can run it in Node.
 */
export type BallWorld = {
  engine: Engine;
  balls: Body[];
  walls: Body[];
  landed: boolean[];
  grabbed: Constraint | null;
  radius: number;
  width: number;
  dockTop: number;
  dockHeight: number;
};

const CEILING_Y = -600;

export function createBallWorld(o: { width: number; height: number; dockTop: number; dockHeight: number; radius: number; count: number }): BallWorld {
  const engine = Engine.create({ gravity: { x: 0, y: 1.2 } });
  const balls = Array.from({ length: o.count }, (_, i) =>
    Bodies.circle(o.width * (0.2 + 0.2 * i), o.dockTop - 200 - i * 90, o.radius, {
      restitution: 0.6,
      friction: 0.05,
      frictionAir: 0.01,
    }),
  );
  Composite.add(engine.world, balls);
  const w: BallWorld = {
    engine,
    balls,
    walls: [],
    landed: balls.map(() => false),
    grabbed: null,
    radius: o.radius,
    width: o.width,
    dockTop: o.dockTop,
    dockHeight: o.dockHeight,
  };
  buildWalls(w);
  return w;
}

const floorTop = (w: BallWorld) => w.dockTop + w.dockHeight;

/** Floor, side walls and a fixed ceiling. The floor moves with the dock, so these are rebuilt. */
function buildWalls(w: BallWorld) {
  Composite.remove(w.engine.world, w.walls);
  const floor = floorTop(w);
  const wallHeight = floor - CEILING_Y + 100;
  const wallY = (floor + CEILING_Y) / 2;
  w.walls = [
    Bodies.rectangle(w.width / 2, floor + 25, w.width + 400, 50, { isStatic: true }),
    Bodies.rectangle(-25, wallY, 50, wallHeight, { isStatic: true }),
    Bodies.rectangle(w.width + 25, wallY, 50, wallHeight, { isStatic: true }),
    Bodies.rectangle(w.width / 2, CEILING_Y, w.width + 400, 50, { isStatic: true }),
  ];
  Composite.add(w.engine.world, w.walls);
}

export function step(w: BallWorld, dtMs: number): void {
  Engine.update(w.engine, Math.min(dtMs, 32));
  const floor = floorTop(w);
  w.balls.forEach((b, i) => {
    if (b.position.y + w.radius >= floor - 2) w.landed[i] = true;
  });
}

/** The dock's top is now `dockTop` (viewport px): carry every ball along and move the floor. */
export function syncDock(w: BallWorld, dockTop: number): void {
  const delta = dockTop - w.dockTop;
  if (delta === 0) return;
  w.dockTop = dockTop;
  w.balls.forEach((b) => Body.setPosition(b, { x: b.position.x, y: b.position.y + delta }));
  buildWalls(w);
}

/** New viewport size: rebuild the walls and keep every ball inside. */
export function resize(w: BallWorld, width: number, _height: number, dockTop: number): void {
  w.width = width;
  w.dockTop = dockTop;
  buildWalls(w);
  w.balls.forEach((b) => {
    const x = Math.min(Math.max(b.position.x, w.radius), Math.max(w.radius, width - w.radius));
    if (x !== b.position.x) Body.setPosition(b, { x, y: b.position.y });
  });
}

export function toss(w: BallWorld, index: number, vx: number, vy: number): void {
  Body.setVelocity(w.balls[index], { x: vx, y: vy });
  Body.setAngularVelocity(w.balls[index], (vx >= 0 ? 1 : -1) * 0.1);
}

export function grab(w: BallWorld, index: number, x: number, y: number): void {
  release(w);
  const body = w.balls[index];
  w.grabbed = Constraint.create({
    pointA: { x, y },
    bodyB: body,
    pointB: { x: x - body.position.x, y: y - body.position.y },
    length: 0,
    stiffness: 0.2,
    damping: 0.1,
  });
  Composite.add(w.engine.world, w.grabbed);
}

export function drag(w: BallWorld, x: number, y: number): void {
  if (w.grabbed) w.grabbed.pointA = { x, y };
}

export function release(w: BallWorld): void {
  if (!w.grabbed) return;
  Composite.remove(w.engine.world, w.grabbed);
  w.grabbed = null;
}

/** Every ball has landed at least once, nothing is held, and all balls are (nearly) still. */
export function isAtRest(w: BallWorld): boolean {
  return !w.grabbed && w.landed.every(Boolean) && w.balls.every((b) => b.speed < 0.15 && b.angularSpeed < 0.01);
}

export function positions(w: BallWorld): { x: number; y: number; angle: number }[] {
  return w.balls.map((b) => ({ x: b.position.x, y: b.position.y, angle: b.angle }));
}
