import { smoothstep } from '@shared/utilities/math';
import type { RandomSource } from '@shared/utilities/random';
import { DataTexture, FloatType, RGBAFormat } from 'three';

/** Where things happen, in metres from the start. One metre is one unit in the scene. */
export const STOPS = { village: 326, hill: 690, yard: 912, home: 938 } as const;

/** Half the width of the cleared road. */
export const ROAD_HALF = 3.4;

/** The world is a small round planet: it falls away by BOW x distance². */
export const BOW = 0.0019;

const FIRST = -140;
const LAST = 1110;

/**
 * The game thinks the road is perfectly straight: `d` metres forward, `x` metres to the side.
 * The route says how that straight road is laid over hills and around corners when it is drawn.
 */
export interface Route {
  /** One pixel per metre: side, height, half width of the road. Read by every vertex shader. */
  readonly texture: DataTexture;
  readonly first: number;
  /** How far the road has moved sideways at this distance, and how fast it is moving. */
  side(d: number): number;
  heading(d: number): number;
  height(d: number): number;
  slope(d: number): number;
}

/** The road opens into a round yard in front of the house. */
export const YARD = { d: STOPS.home - 3, radius: 10 } as const;

/** Metres from the edge of the cleared snow. Negative on the road and in the yard. */
export function beyondRoad(x: number, d: number): number {
  const road = d < YARD.d ? Math.abs(x) - ROAD_HALF : Infinity;
  return Math.min(road, Math.hypot(x, d - YARD.d) - YARD.radius);
}

/** Half the width of the cleared snow at this distance. */
function halfWidth(d: number): number {
  const yard = Math.sqrt(Math.max(0, YARD.radius ** 2 - (d - YARD.d) ** 2));
  return Math.max(d < YARD.d ? ROAD_HALF : 0, yard);
}

export function createRoute(random: RandomSource, calm: boolean): Route {
  const swing = calm ? 0.45 : 1;
  const [a, b, c] = [random.range(0, 6.28), random.range(0, 6.28), random.range(0, 6.28)];
  const count = LAST - FIRST + 1;
  const data = new Float32Array(count * 4);
  for (let i = 0; i < count; i += 1) {
    const d = FIRST + i;
    const free = (1 - smoothstep(STOPS.home - 170, STOPS.home - 20, d)) * swing;
    data[i * 4] = free * (15 * Math.sin(d * 0.0152 + a) + 4.6 * Math.sin(d * 0.0287 + b));
    data[i * 4 + 1] = free * (1.5 * Math.sin(d * 0.0205 + c) + 0.45 * Math.sin(d * 0.047));
    data[i * 4 + 2] = halfWidth(d);
  }
  const texture = new DataTexture(data, count, 1, RGBAFormat, FloatType);
  texture.needsUpdate = true;

  const read = (d: number, channel: number): number => {
    const t = Math.min(count - 1.001, Math.max(0, d - FIRST));
    const i = Math.floor(t);
    const from = data[i * 4 + channel] ?? 0;
    return from + ((data[i * 4 + 4 + channel] ?? 0) - from) * (t - i);
  };
  const change = (d: number, channel: number): number => (read(d + 1.5, channel) - read(d - 1.5, channel)) / 3;

  return {
    texture,
    first: FIRST,
    side: (d) => read(d, 0),
    heading: (d) => change(d, 0),
    height: (d) => read(d, 1),
    slope: (d) => change(d, 1),
  };
}
