import { clamp, lerp, smoothstep } from '@shared/utilities/math';
import { createNoise } from '@shared/utilities/noise';
import type { RandomSource } from '@shared/utilities/random';
import { STOPS, beyondRoad } from './route';

/** A round place with even ground, for the pond and the houses. */
export interface FlatSpot {
  x: number;
  d: number;
  radius: number;
  level: number;
}

export interface Land {
  /** Height of the snow beside the road, before the world is bent. */
  height(x: number, d: number): number;
}

export function createLand(random: RandomSource, flats: readonly FlatSpot[]): Land {
  const waves = createNoise(Math.floor(random.next() * 1e9));
  /** Between -1 and 1. */
  const noise = (x: number, y: number): number => waves(x, y) * 2 - 1;

  /** 1 in the wild forest, small between the houses. */
  const wild = (d: number): number => {
    const village = smoothstep(STOPS.village - 40, STOPS.village + 10, d) * (1 - smoothstep(STOPS.hill - 30, STOPS.hill + 40, d));
    const yard = smoothstep(STOPS.yard - 50, STOPS.yard, d);
    return 1 - 0.78 * Math.max(village, yard);
  };

  return {
    height(x, d) {
      const beyond = beyondRoad(x, d);
      if (beyond < -0.3) return 0;
      const free = wild(d);
      const yard = smoothstep(STOPS.yard - 6, STOPS.yard + 8, d);
      const bank = 0.36 * smoothstep(-0.3, lerp(0.55, 2.8, yard), beyond) * (0.85 + 0.4 * noise(d * 0.31, x > 0 ? 3 : 9));
      const hills = smoothstep(5, 34, beyond) * (5.2 + 3.4 * noise(x * 0.045, d * 0.03)) * free;
      let rest = hills + smoothstep(2, 9, beyond) * noise(x * 0.17 + 40, d * 0.14) * (0.35 + 0.65 * free);
      for (const spot of flats) {
        const away = Math.hypot(x - spot.x, d - spot.d) / spot.radius;
        if (away < 1.5) rest = lerp(spot.level - 0.3, rest, smoothstep(0.75, 1.5, away));
      }
      return clamp(bank + rest * smoothstep(0, 6, beyond), 0, 14);
    },
  };
}
