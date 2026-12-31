import { easeInOut } from '@shared/animations/easing';
import type { Viewport } from '@shared/game-engine/viewport';
import { clamp, damp, lerp } from '@shared/utilities/math';
import { VILLAGE } from '../village/places';

/** The view never shows more than this part of the village, so there is always something to discover. */
const WIDEST = 0.8;
/** The village is never drawn smaller than this, so everything stays large enough for a finger. */
const SMALLEST = 610;
/** Picture kept beyond the ends. The view may stretch into it and springs back. */
const MARGIN = 38;
/** Seconds until a push has faded to a third. */
const GLIDE = 0.42;

/** Turns the player's head: follows the finger exactly, rolls out softly and stops softly at the ends. */
export interface LookCamera {
  /** The place of the village in the middle of the screen. */
  readonly x: number;
  readonly y: number;
  /** CSS pixels per village unit. */
  readonly scale: number;
  /** Part of the village on the screen, in village units. */
  readonly width: number;
  readonly height: number;
  /** CSS pixels per second. */
  readonly speed: number;
  /** How far the player has turned the view so far, in CSS pixels. */
  readonly turned: number;
  /** The smallest radius a finger hits, in village units. */
  readonly reach: number;
  resize(view: Viewport): void;
  grab(): void;
  drag(dx: number, dy: number): void;
  /** Let go. `roll` keeps the speed of the finger for a soft glide. */
  release(roll: boolean): void;
  /** Move by CSS pixels at once: the wheel and the arrow keys. */
  push(dx: number, dy: number): void;
  /** Look at a place. A finger on the screen is always stronger. */
  glide(x: number, seconds: number, y?: number): void;
  /** Look at a place at once. */
  jump(x: number, y?: number): void;
  update(dt: number): void;
  /** Set the canvas so that drawing uses village units. Layers with a smaller depth are farther away and move less. */
  enter(ctx: CanvasRenderingContext2D, depth?: number): void;
  screenX(x: number, depth?: number): number;
  screenY(y: number, depth?: number): number;
  worldX(x: number): number;
  worldY(y: number): number;
  /** Is a place on the screen? `margin` is in village units and may be negative. */
  sees(x: number, margin?: number, y?: number): boolean;
}

/** Pull harder and harder against a rubber band. */
const stretch = (value: number, low: number, high: number): number => {
  const give = (over: number): number => MARGIN * (1 - 1 / (over / MARGIN / 1.6 + 1));
  if (value < low) return low - give(low - value);
  if (value > high) return high + give(value - high);
  return value;
};

export function createCamera(): LookCamera {
  const view = { width: 1, height: 1, pixels: 1 };
  const low = { x: 0, y: 0 };
  const high = { x: 0, y: 0 };
  /** Where the finger wants to look, before the rubber band at the ends. */
  const want = { x: VILLAGE.width / 2, y: VILLAGE.height / 2 };
  const speed = { x: 0, y: 0 };
  const trail: { time: number; x: number; y: number }[] = [];
  let scale = 1;
  let held = false;
  let turned = 0;
  let ride: { fromX: number; fromY: number; toX: number; toY: number; time: number; seconds: number } | null = null;
  let still = { x: 0, y: 0, rate: 0 };

  const seenX = (): number => stretch(want.x, low.x, high.x);
  /** The picture ends at the sky and at the snow, so there is no rubber band up and down. */
  const seenY = (): number => clamp(want.y, low.y, Math.max(low.y, high.y));
  /** Far layers barely follow up and down, or the hills would slide out of place on wide screens. */
  const deepY = (depth: number): number => 1 - (1 - depth) * 0.35;

  const camera: LookCamera = {
    get x() { return seenX(); },
    get y() { return seenY(); },
    get scale() { return scale; },
    get width() { return view.width / scale; },
    get height() { return view.height / scale; },
    get speed() { return still.rate; },
    get turned() { return turned; },
    get reach() { return 27 / scale; },
    resize({ width, height, scale: pixels }) {
      const first = view.width === 1;
      Object.assign(view, { width, height, pixels });
      scale = Math.max(height / VILLAGE.height, width / (VILLAGE.width * WIDEST), SMALLEST / VILLAGE.height);
      low.x = width / scale / 2 + MARGIN;
      high.x = VILLAGE.width - low.x;
      low.y = height / scale / 2;
      high.y = VILLAGE.height - low.y;
      if (first) want.y = VILLAGE.eyes;
      want.x = clamp(want.x, low.x, high.x);
      want.y = clamp(want.y, low.y, Math.max(low.y, high.y));
      ride = null;
    },
    grab() {
      want.x = seenX();
      want.y = seenY();
      ride = null;
      held = true;
      speed.x = speed.y = 0;
      trail.length = 0;
    },
    drag(dx, dy) {
      turned += Math.abs(dx);
      want.x -= dx / scale;
      want.y -= dy / scale;
      trail.push({ time: performance.now(), x: want.x, y: want.y });
      if (trail.length > 8) trail.shift();
    },
    release(roll) {
      held = false;
      want.x = seenX();
      want.y = seenY();
      if (!roll) return;
      const now = performance.now();
      const recent = trail.filter((point) => now - point.time < 90);
      const first = recent[0];
      const last = recent[recent.length - 1];
      if (first && last && last.time > first.time) {
        const seconds = Math.max(0.016, (now - first.time) / 1000);
        speed.x = clamp((last.x - first.x) / seconds, -4200 / scale, 4200 / scale);
        speed.y = clamp((last.y - first.y) / seconds, -4200 / scale, 4200 / scale);
      }
    },
    push(dx, dy) {
      turned += Math.abs(dx);
      ride = null;
      want.x = clamp(want.x + dx / scale, low.x, high.x);
      want.y = clamp(want.y + dy / scale, low.y, Math.max(low.y, high.y));
    },
    glide(x, seconds, y = VILLAGE.eyes) {
      if (held) return;
      speed.x = speed.y = 0;
      ride = { fromX: seenX(), fromY: seenY(), toX: clamp(x, low.x, high.x), toY: clamp(y, low.y, Math.max(low.y, high.y)), time: 0, seconds };
    },
    jump(x, y = VILLAGE.eyes) {
      ride = null;
      speed.x = speed.y = 0;
      want.x = clamp(x, low.x, high.x);
      want.y = clamp(y, low.y, Math.max(low.y, high.y));
    },
    update(dt) {
      if (ride) {
        ride.time += dt;
        const t = easeInOut(Math.min(1, ride.time / ride.seconds));
        want.x = lerp(ride.fromX, ride.toX, t);
        want.y = lerp(ride.fromY, ride.toY, t);
        if (ride.time >= ride.seconds) ride = null;
      } else if (!held) {
        want.x += speed.x * dt;
        want.y += speed.y * dt;
        for (const axis of ['x', 'y'] as const) {
          const end = clamp(want[axis], low[axis], Math.max(low[axis], high[axis]));
          const outside = end !== want[axis];
          speed[axis] *= Math.exp(-dt / (outside ? 0.05 : GLIDE));
          if (Math.abs(speed[axis]) < 3) speed[axis] = 0;
          if (outside) want[axis] = Math.abs(want[axis] - end) < 0.1 ? end : damp(want[axis], end, 10, dt);
        }
      }
      const x = seenX();
      const y = seenY();
      const rate = (Math.hypot(x - still.x, y - still.y) * scale) / Math.max(dt, 0.001);
      still.rate = damp(still.rate, rate, 9, dt);
      still.x = x;
      still.y = y;
    },
    enter(ctx, depth = 1) {
      const zoom = view.pixels * scale;
      ctx.setTransform(zoom, 0, 0, zoom, camera.screenX(0, depth) * view.pixels, camera.screenY(0, depth) * view.pixels);
    },
    screenX: (x, depth = 1) => view.width / 2 + (x - VILLAGE.width / 2 - (seenX() - VILLAGE.width / 2) * depth) * scale,
    screenY: (y, depth = 1) => view.height / 2 + (y - VILLAGE.height / 2 - (seenY() - VILLAGE.height / 2) * deepY(depth)) * scale,
    worldX: (x) => seenX() + (x - view.width / 2) / scale,
    worldY: (y) => seenY() + (y - view.height / 2) / scale,
    sees(x, margin = 0, y) {
      const inside = Math.abs(x - seenX()) < view.width / scale / 2 + margin;
      return inside && (y === undefined || Math.abs(y - seenY()) < view.height / scale / 2 + margin);
    },
  };
  return camera;
}
