import { damp } from '@shared/utilities/math';
import type { Car } from '../driving/car';
import type { Decals } from '../rendering/decals';
import type { StarSpot } from './plan';
import type { Stars } from '../encounters/stars';
import type { Steering } from '../driving/steering';

const PATIENCE = 6;

/**
 * Quiet help. When nobody steers for a while, the next stars come to the car and lead to the side,
 * and arrows of light beside the car show where to go.
 */
export function createGuide(car: Car, stars: Stars, steering: Steering, decals: Decals): { update(dt: number, time: number): void } {
  let glow = 0;
  let side = 1;
  let goal: StarSpot | null = null;

  return {
    update(dt, time) {
      const waiting = steering.idle > PATIENCE;
      if (!waiting || (goal && goal.d < car.d)) goal = null;
      if (waiting && !goal) goal = stars.invite(car.d + 30, car.x);
      const next = waiting ? stars.next(car.d + 3) : null;
      const aside = next ? next.x - car.x : 0;
      const far = Math.abs(aside) > 0.9;
      if (far) side = Math.sign(aside);
      glow = damp(glow, far ? 1 : 0, 6, dt);
      if (glow < 0.02) return;
      for (let i = 0; i < 3; i += 1) {
        const beat = 0.35 + 0.65 * Math.max(0, Math.sin(time * 5.5 - i * 1.1));
        decals.add('arrow', car.x + side * (1.75 + i * 0.62), 0.03, car.d + 0.4 + i * 1.5, 1.7, 1.8, -side * 0.62, 1, 0.72, 0.18, glow * beat);
      }
    },
  };
}
