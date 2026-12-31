import { trackKeyboard } from '@shared/game-engine/keyboard';
import { trackPointer } from '@shared/game-engine/pointer';
import type { Viewport } from '@shared/game-engine/viewport';
import { clamp } from '@shared/utilities/math';

/** The car stays this far from the middle of the road. */
export const LANE = 2.5;

/**
 * One rule for every kind of input: the car goes to where the finger or the mouse is.
 * Pressing on the left side of the picture steers left, sliding steers along. Arrow keys work too.
 */
export interface Steering {
  /** The wanted place on the road, from -LANE to LANE. */
  readonly aim: number;
  /** Seconds since the player last moved the car. */
  readonly idle: number;
  update(dt: number): void;
  /** Where to touch the screen to reach a place on the road. */
  touchFor(x: number): { x: number; y: number };
  destroy(): void;
}

export function createSteering(host: HTMLElement, view: Viewport): Steering {
  let aim = 0;
  let idle = 0;
  let live = false;
  const keys = trackKeyboard(() => { live = true; });
  const reach = (): number => Math.min(view.width * 0.36, 210);

  const turn = (next: number): void => {
    const wanted = clamp(next, -LANE, LANE);
    if (Math.abs(wanted - aim) > 0.04) idle = 0;
    aim = wanted;
  };
  const toLane = (x: number): number => ((x - view.width / 2) / reach()) * LANE;
  const stop = trackPointer(host, {
    down(point) {
      live = true;
      turn(toLane(point.x));
    },
    // A mouse steers without pressing. The first press or key wakes the wheel up.
    move(point, pressed) {
      if (pressed || live) turn(toLane(point.x));
    },
  });

  return {
    get aim() {
      return aim;
    },
    get idle() {
      return idle;
    },
    update(dt) {
      idle += dt;
      const push = Number(keys.held('right')) - Number(keys.held('left'));
      if (push) turn(aim + push * 8 * dt);
    },
    touchFor: (x) => ({ x: view.width / 2 + (clamp(x, -LANE, LANE) / LANE) * reach(), y: view.height * 0.7 }),
    destroy() {
      stop();
      keys.destroy();
    },
  };
}
