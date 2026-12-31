import { trackKeyboard } from '@shared/game-engine/keyboard';
import { trackPointer } from '@shared/game-engine/pointer';
import { clamp } from '@shared/utilities/math';
import type { Point } from '../drawing/lines';

/** What the tracer needs to know about the sky. */
export interface TracerTarget {
  /** The next star on the screen and how near is near enough, or null when nothing can be reached now. */
  next(): (Point & { reach: number }) | null;
  /** The next star was reached. Must move `next()` forward. */
  onReach(): void;
  /** The finger touches the sky at this place. */
  onTouch(point: Point): void;
}

export interface Tracer {
  readonly x: number;
  readonly y: number;
  readonly pressed: boolean;
  /** Call in every frame: a star can also arrive under a finger that waits. */
  update(): void;
  /** How close the finger is to the next star, 0 to 1. */
  near(): number;
  destroy(): void;
}

/** A tap may be a bit further away than a line that passes by. */
const TAP_BONUS = 1.35;

/** Turns finger, mouse and keys into "the next star was reached". Never misses a star, however fast the finger is. */
export function createTracer(host: HTMLElement, target: TracerTarget): Tracer {
  let x = 0;
  let y = 0;
  let pressed = false;

  /** Walk along the way of the finger and collect every star that lies on it, in the right order. */
  const sweep = (fromX: number, fromY: number, toX: number, toY: number, bonus: number): void => {
    let startX = fromX;
    let startY = fromY;
    for (let star = target.next(); star; star = target.next()) {
      const dx = toX - startX;
      const dy = toY - startY;
      const length = dx * dx + dy * dy;
      const t = length > 0 ? clamp(((star.x - startX) * dx + (star.y - startY) * dy) / length) : 0;
      const nearX = startX + dx * t;
      const nearY = startY + dy * t;
      if (Math.hypot(star.x - nearX, star.y - nearY) > star.reach * bonus) return;
      target.onReach();
      startX = nearX;
      startY = nearY;
    }
  };

  const stopPointer = trackPointer(host, {
    down(point) {
      pressed = true;
      ({ x, y } = point);
      target.onTouch(point);
      sweep(x, y, x, y, TAP_BONUS);
    },
    move(point, isPressed) {
      const lastX = x;
      const lastY = y;
      ({ x, y } = point);
      if (!isPressed) return;
      target.onTouch(point);
      sweep(lastX, lastY, x, y, 1);
    },
    up() {
      pressed = false;
    },
  });

  const keyboard = trackKeyboard(() => {
    if (target.next()) target.onReach();
  });

  return {
    update() {
      if (pressed) sweep(x, y, x, y, 1);
    },
    get x() {
      return x;
    },
    get y() {
      return y;
    },
    get pressed() {
      return pressed;
    },
    near() {
      const star = pressed ? target.next() : null;
      return star ? clamp(1 - (Math.hypot(star.x - x, star.y - y) - star.reach) / (star.reach * 2)) : 0;
    },
    destroy() {
      stopPointer();
      keyboard.destroy();
    },
  };
}
