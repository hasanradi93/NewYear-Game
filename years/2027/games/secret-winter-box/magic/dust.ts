import { TAU } from '@shared/utilities/math';
import { GOLD, PALE, WHITE, type Picture, type Sprites, type Tint } from '../drawing/sprites';

interface Speck {
  alive: boolean;
  picture: Picture;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  age: number;
  life: number;
  gravity: number;
  drag: number;
  turn: number;
  spin: number;
  light: number;
  tint: Tint;
}

const MAGIC: readonly Tint[] = [GOLD, PALE, [1, 0.5, 0.36], [0.55, 0.9, 0.72], [0.62, 0.78, 1]];

/** Small things that fly for a moment: puffs of snow, sparks, golden dust. */
export interface Dust {
  /** Snow that jumps away from a tile or a paw. */
  puff(x: number, y: number, z: number, count: number, power: number): void;
  sparks(x: number, y: number, z: number, count: number, power: number): void;
  /** Slow golden dust that rises from the box. */
  rise(x: number, y: number, z: number, wide: number, count: number): void;
  /** Little stars thrown up in a fountain. */
  stars(x: number, y: number, z: number, count: number): void;
  update(dt: number, sprites: Sprites): void;
}

export function createDust(limit: number): Dust {
  const specks: Speck[] = Array.from({ length: limit }, () => ({
    alive: false, picture: 'snow', x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, size: 0, age: 0, life: 1, gravity: 0, drag: 0, turn: 0, spin: 0, light: 0, tint: WHITE,
  }));
  let next = 0;

  /** Reuses the oldest speck, so nothing new is created while playing. */
  const take = (picture: Picture, x: number, y: number, z: number, tint: Tint): Speck => {
    const speck = specks[next]!;
    next = (next + 1) % limit;
    return Object.assign(speck, { alive: true, picture, x, y, z, tint, age: 0, turn: Math.random() * TAU, spin: (Math.random() - 0.5) * 5, light: 1 });
  };

  return {
    puff(x, y, z, count, power) {
      for (let i = 0; i < count; i += 1) {
        const a = (i / count) * TAU + Math.random() * 0.5;
        const speed = power * (0.6 + Math.random() * 0.6);
        const speck = take('snow', x + Math.cos(a) * 0.42, y, z + Math.sin(a) * 0.42, WHITE);
        Object.assign(speck, { vx: Math.cos(a) * speed, vy: speed * (0.5 + Math.random() * 0.7), vz: Math.sin(a) * speed, size: 0.1 + Math.random() * 0.13, life: 0.45 + Math.random() * 0.3, gravity: -3.4, drag: 3.2, light: 0.12 });
      }
    },
    sparks(x, y, z, count, power) {
      for (let i = 0; i < count; i += 1) {
        const a = Math.random() * TAU;
        const speed = power * (0.3 + Math.random() * 0.8);
        const speck = take(i % 3 ? 'spark' : 'glow', x, y, z, MAGIC[i % 3 ? i % 2 : 1]!);
        Object.assign(speck, { vx: Math.cos(a) * speed, vy: power * (0.5 + Math.random() * 0.9), vz: Math.sin(a) * speed, size: 0.09 + Math.random() * 0.14, life: 0.5 + Math.random() * 0.5, gravity: -2.4, drag: 1.8 });
      }
    },
    rise(x, y, z, wide, count) {
      for (let i = 0; i < count; i += 1) {
        const speck = take(i % 4 ? 'glow' : 'spark', x + (Math.random() - 0.5) * wide, y + Math.random() * 0.3, z + (Math.random() - 0.5) * wide, MAGIC[i % 2]!);
        Object.assign(speck, { vx: (Math.random() - 0.5) * 0.4, vy: 0.7 + Math.random() * 1.3, vz: (Math.random() - 0.5) * 0.4, size: 0.06 + Math.random() * 0.11, life: 1.2 + Math.random() * 1.3, gravity: 0.1, drag: 0.5 });
      }
    },
    stars(x, y, z, count) {
      for (let i = 0; i < count; i += 1) {
        const a = Math.random() * TAU;
        const speed = 0.5 + Math.random() * 1.7;
        const speck = take(i % 3 === 0 ? 'spark' : 'star', x, y, z, MAGIC[i % MAGIC.length]!);
        Object.assign(speck, { vx: Math.cos(a) * speed, vy: 2.4 + Math.random() * 2.6, vz: Math.sin(a) * speed * 0.8, size: 0.11 + Math.random() * 0.15, life: 1.3 + Math.random() * 0.9, gravity: -3.1, drag: 0.6, light: 0.8 });
      }
    },
    update(dt, sprites) {
      for (const speck of specks) {
        if (!speck.alive) continue;
        speck.age += dt;
        const t = speck.age / speck.life;
        if (t >= 1) {
          speck.alive = false;
          continue;
        }
        const air = Math.exp(-speck.drag * dt);
        speck.vx *= air;
        speck.vz *= air;
        speck.vy = speck.vy * air + speck.gravity * dt;
        speck.x += speck.vx * dt;
        speck.y += speck.vy * dt;
        speck.z += speck.vz * dt;
        speck.turn += speck.spin * dt;
        const snow = speck.picture === 'snow';
        const size = speck.size * (snow ? 0.8 + t * 1.3 : 1.1 - t * 0.7);
        sprites.add(speck.picture, speck.x, speck.y, speck.z, size, speck.tint, Math.min(1, (1 - t) * 1.7) * (snow ? 0.8 : 1), speck.light, speck.turn);
      }
    },
  };
}
