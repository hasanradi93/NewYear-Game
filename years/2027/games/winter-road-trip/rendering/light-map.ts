import { Color, DataTexture, LinearFilter, RGBAFormat, RepeatWrapping, type Texture } from 'three';

const WIDE = 64;
const LONG = 128;
/** Seconds between two paintings while lamps are waking up. */
const REST = 0.06;
/** Where many lamps meet it gets warmer, but never white. One entry for every 1/256 of light. */
const TONE = Uint8Array.from({ length: 1024 }, (_, i) => 255 * (1 - Math.exp((-i / 256) * 1.15)));

/** A warm pool of light on the ground. `power` can change while the light wakes up. */
export interface Pool {
  readonly x: number;
  readonly d: number;
  readonly radius: number;
  readonly colour: Color;
  power: number;
}

export interface LightMap {
  readonly texture: Texture;
  add(pool: Pool): void;
  /** Draw again after the power of a pool changed. */
  refresh(): void;
  /** Call every frame with the distance of the car. */
  update(d: number, dt: number): void;
}

/**
 * A small picture of the ground, one pixel per metre, that says how much lamp light falls where.
 * The snow and every model read it, so a lamp also warms the trees, fences and penguins around it.
 * The picture covers 128 m and repeats, like a carpet that rolls forward with the car.
 */
export function createLightMap(): LightMap {
  const pools: Pool[] = [];
  const light = new Float32Array(WIDE * LONG * 3);
  const bytes = new Uint8Array(WIDE * LONG * 4);
  const texture = new DataTexture(bytes, WIDE, LONG, RGBAFormat);
  texture.wrapT = RepeatWrapping;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearFilter;
  let dirty = true;
  let sorted = false;
  let drawnAt = -Infinity;
  let rest = 0;

  const stamp = (pool: Pool, from: number, to: number): void => {
    const { x, d, radius, colour, power } = pool;
    for (let row = Math.max(from, Math.ceil(d - radius)); row <= Math.min(to, d + radius); row += 1) {
      const line = ((row % LONG) + LONG) % LONG;
      for (let column = Math.max(0, Math.ceil(x - radius + WIDE / 2)); column < Math.min(WIDE, x + radius + WIDE / 2); column += 1) {
        const away = Math.hypot(column + 0.5 - WIDE / 2 - x, row + 0.5 - d) / radius;
        if (away >= 1) continue;
        const amount = power * (1 - away * away) ** 2;
        const at = (line * WIDE + column) * 3;
        light[at] = (light[at] ?? 0) + colour.r * amount;
        light[at + 1] = (light[at + 1] ?? 0) + colour.g * amount;
        light[at + 2] = (light[at + 2] ?? 0) + colour.b * amount;
      }
    }
  };

  return {
    texture,
    add(pool) {
      pools.push(pool);
      sorted = false;
      dirty = true;
    },
    refresh() {
      dirty = true;
    },
    update(d, dt) {
      rest -= dt;
      if (rest > 0 || (!dirty && Math.abs(d - drawnAt) < 2)) return;
      rest = REST;
      if (!sorted) pools.sort((a, b) => a.d - b.d);
      sorted = true;
      dirty = false;
      drawnAt = d;
      light.fill(0);
      const from = Math.floor(d) - 22;
      const to = from + LONG - 1;
      for (const pool of pools) {
        if (pool.d > to + pool.radius) break;
        if (pool.power > 0.004 && pool.d > from - pool.radius) stamp(pool, from, to);
      }
      for (let i = 0; i < WIDE * LONG; i += 1) {
        for (let c = 0; c < 3; c += 1) bytes[i * 4 + c] = TONE[Math.min(1023, (light[i * 3 + c]! * 256) | 0)]!;
      }
      texture.needsUpdate = true;
    },
  };
}
