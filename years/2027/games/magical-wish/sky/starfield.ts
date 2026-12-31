import { TAU } from '@shared/utilities/math';
import type { RandomSource } from '@shared/utilities/random';

/** Numbers for one star: x, y, size, phase, colour, brightness. */
export const STAR_NUMBERS = 6;

/** The milky way: a wavy ring around the middle of the wheel. The sky shader paints its mist with the same formula. */
export const milkyWayRadius = (angle: number): number => 1.06 + 0.2 * Math.sin(angle + 0.4) + 0.14 * Math.sin(angle * 2 + 0.2);

/**
 * Stars on a wheel with the radius of the picture place = 1. The sky turns around the middle of the wheel.
 * Many are tiny, a few are big, and they gather along the milky way.
 */
export function createStarfield(random: RandomSource, count: number, reach: number): Float32Array {
  const data = new Float32Array(count * STAR_NUMBERS);
  for (let i = 0; i < count; i += 1) {
    const angle = random.range(-Math.PI, Math.PI);
    const inBand = random.chance(0.62);
    const spread = (random.next() + random.next() + random.next() - 1.5) * 0.27;
    const radius = inBand ? milkyWayRadius(angle) + spread : Math.sqrt(random.next()) * reach;
    const rank = random.next();
    const size = rank > 0.994 ? random.range(13, 21) : rank > 0.95 ? random.range(4.2, 6.6) : inBand ? random.range(1.6, 2.7) : random.range(1.8, 3.6);
    const light = rank > 0.994 ? random.range(0.7, 1) : rank > 0.95 ? random.range(0.75, 1) : random.range(0.2, 0.85);
    data.set([Math.sin(angle) * radius, -Math.cos(angle) * radius, size, random.next() * TAU, random.next(), light], i * STAR_NUMBERS);
  }
  return data;
}
