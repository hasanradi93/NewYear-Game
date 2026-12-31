import type { Particles } from '@shared/animations/particles';
import { glowSprite } from '@shared/animations/sprites';
import type { GameContext } from '@shared/game-engine/contract';
import { lerp } from '@shared/utilities/math';
import type { Point } from '../drawing/lines';
import type { Wanderers } from '../sky/wanderers';
import { GOLD } from '../stars/star-sprites';
import type { Layout } from '../story/layout';

/** What the player should do now. */
interface Task {
  /** Another number means another star. */
  readonly key: number;
  readonly star: Point;
  /** The way from the last star to this one, from 0 to 1. Null before the first star. */
  way(t: number): Point | null;
}

/** Seconds without a new star until the comet shows the way, and between two comets. */
const PATIENCE = 7;
const AGAIN = 6;
/** Seconds the faint dust needs from star to star. */
const FLOW = 1.5;

export interface Helper {
  update(dt: number, layout: Layout): void;
}

/** Nobody gets lost: faint dust always flows to the next star. After a while a small comet flies there, and then the words come back. */
export function createHelper(hud: GameContext['hud'], sparkles: Particles, wanderers: Wanderers, task: () => Task | null): Helper {
  let key = -1;
  let idle = 0;
  let calls = 0;
  let flow = 0;
  let grain = 0;

  const path = (from: number, layout: Layout) => (t: number): Point | null => {
    const now = task();
    if (!now || now.key !== from) return null;
    return now.way(t) ?? { x: lerp(layout.x + layout.size * 0.9, now.star.x, t), y: lerp(layout.y - layout.size * 1.1, now.star.y, t * t) };
  };

  return {
    update(dt, layout) {
      const now = task();
      if (!now) {
        key = -1;
        return;
      }
      if (now.key !== key) {
        key = now.key;
        idle = 0;
        calls = 0;
        flow = 0;
      }
      idle += dt;
      flow = (flow + dt / FLOW) % 1.35;
      grain += dt * 26;
      if (grain >= 1) {
        grain = 0;
        const spot = flow < 1 ? now.way(flow) : null;
        if (spot) sparkles.add({ x: spot.x + (Math.random() - 0.5) * 7, y: spot.y + (Math.random() - 0.5) * 7, life: 0.9, size: 7 + Math.random() * 5, shrink: 0.3, glow: true, sprite: glowSprite(GOLD) });
      }
      if (idle < PATIENCE + calls * AGAIN) return;
      calls += 1;
      wanderers.guide(path(key, layout));
      if (calls % 2 === 0) hud.hint(key % 10 === 0 ? 'Touch the bright star' : 'Follow the little comet to the next star', 4);
    },
  };
}
