import { TAU } from '@shared/utilities/math';
import type { SpriteName, Sprites } from './sprites';

/** One small thing in the air. Unused ones wait in the pool, so nothing is created during play. */
interface Bit {
  live: boolean;
  name: SpriteName;
  x: number; y: number; d: number;
  vx: number; vy: number; vd: number;
  age: number; life: number;
  size: number; grow: number;
  red: number; green: number; blue: number;
  add: number; strength: number;
  gravity: number; drag: number;
  turn: number; spin: number;
}

type Paint = readonly [number, number, number];

const CONFETTI: readonly Paint[] = [[1, 0.36, 0.4], [1, 0.78, 0.3], [0.45, 0.86, 0.66], [0.5, 0.72, 1], [1, 0.62, 0.82], [1, 0.97, 0.9]];
const GOLD: Paint = [1, 0.82, 0.42];

/** Snow puffs, sparkles, confetti and smoke. */
export interface Bits {
  /** White clouds of snow. `power` is how far they fly. */
  puff(x: number, y: number, d: number, count: number, power: number, ahead?: number): void;
  sparkle(x: number, y: number, d: number, count: number, power: number, paint?: Paint): void;
  confetti(x: number, y: number, d: number, count: number, ahead: number): void;
  smoke(x: number, y: number, d: number): void;
  /** A tiny light that stays behind the car. */
  trail(x: number, y: number, d: number, paint?: Paint): void;
  update(dt: number): void;
}

export function createBits(sprites: Sprites, limit: number): Bits {
  const pool: Bit[] = Array.from({ length: limit }, () => ({
    live: false, name: 'snow', x: 0, y: 0, d: 0, vx: 0, vy: 0, vd: 0, age: 0, life: 1, size: 1, grow: 0,
    red: 1, green: 1, blue: 1, add: 0, strength: 1, gravity: 0, drag: 0, turn: 0, spin: 0,
  }));
  let next = 0;

  const take = (name: SpriteName, x: number, y: number, d: number, paint: Paint): Bit => {
    const bit = pool[next]!;
    next = (next + 1) % limit;
    bit.live = true;
    bit.name = name;
    bit.x = x;
    bit.y = y;
    bit.d = d;
    [bit.red, bit.green, bit.blue] = paint;
    bit.age = 0;
    bit.turn = Math.random() * TAU;
    bit.spin = (Math.random() - 0.5) * 6;
    return bit;
  };

  return {
    puff(x, y, d, count, power, ahead = 0) {
      for (let i = 0; i < count; i += 1) {
        const shade = 0.86 + Math.random() * 0.14;
        const bit = take('snow', x + (Math.random() - 0.5) * 1.4, y + Math.random() * 0.4, d + (Math.random() - 0.5) * 0.8, [shade * 0.96, shade * 0.98, 1]);
        const around = Math.random() * TAU;
        const out = power * (0.35 + Math.random() * 0.75);
        bit.vx = Math.cos(around) * out;
        bit.vd = Math.sin(around) * out * 0.7 + ahead;
        bit.vy = power * (0.45 + Math.random() * 0.9);
        bit.life = 0.55 + Math.random() * 0.55;
        bit.size = 0.35 + Math.random() * 0.75;
        bit.grow = 1.5;
        bit.add = 0;
        bit.strength = 0.92;
        bit.gravity = 9;
        bit.drag = 1.8;
      }
    },
    sparkle(x, y, d, count, power, paint = GOLD) {
      for (let i = 0; i < count; i += 1) {
        const bit = take(i % 3 ? 'spark' : 'glow', x, y, d, paint);
        const around = Math.random() * TAU;
        const up = Math.random() * 1.6 - 0.6;
        bit.vx = Math.cos(around) * power * (0.4 + Math.random() * 0.6);
        bit.vd = Math.sin(around) * power * 0.6 + power;
        bit.vy = power * up;
        bit.life = 0.4 + Math.random() * 0.5;
        bit.size = 0.28 + Math.random() * 0.42;
        bit.grow = -0.75;
        bit.add = 1;
        bit.strength = 1;
        bit.gravity = 3;
        bit.drag = 2.2;
      }
    },
    confetti(x, y, d, count, ahead) {
      for (let i = 0; i < count; i += 1) {
        const bit = take('paper', x, y, d, CONFETTI[i % CONFETTI.length]!);
        const around = Math.random() * TAU;
        const out = 1.5 + Math.random() * 4.5;
        bit.vx = Math.cos(around) * out;
        bit.vd = Math.sin(around) * out * 0.8 + ahead;
        bit.vy = 5 + Math.random() * 7;
        bit.life = 1.3 + Math.random() * 1.1;
        bit.size = 0.24 + Math.random() * 0.2;
        bit.grow = 0;
        bit.add = 0;
        bit.strength = 1;
        bit.gravity = 9;
        bit.drag = 1.5;
        bit.spin = (Math.random() - 0.5) * 16;
      }
    },
    smoke(x, y, d) {
      const bit = take('snow', x, y, d, [0.82, 0.84, 0.95]);
      bit.vx = (Math.random() - 0.5) * 0.4;
      bit.vd = 0;
      bit.vy = 0.6 + Math.random() * 0.5;
      bit.life = 1.1 + Math.random() * 0.7;
      bit.size = 0.28;
      bit.grow = 3.2;
      bit.add = 0;
      bit.strength = 0.4;
      bit.gravity = -0.4;
      bit.drag = 0.8;
    },
    trail(x, y, d, paint = GOLD) {
      const bit = take('spark', x + (Math.random() - 0.5) * 1.7, y, d, paint);
      bit.vx = (Math.random() - 0.5) * 0.8;
      bit.vd = 0;
      bit.vy = 0.4 + Math.random() * 1.1;
      bit.life = 0.5 + Math.random() * 0.5;
      bit.size = 0.3 + Math.random() * 0.35;
      bit.grow = -0.8;
      bit.add = 1;
      bit.strength = 1;
      bit.gravity = 0;
      bit.drag = 1;
    },
    update(dt) {
      for (const bit of pool) {
        if (!bit.live) continue;
        bit.age += dt;
        const t = bit.age / bit.life;
        if (t >= 1) {
          bit.live = false;
          continue;
        }
        const air = Math.exp(-bit.drag * dt);
        bit.vx *= air;
        bit.vd *= air;
        bit.vy = bit.vy * air - bit.gravity * dt;
        bit.x += bit.vx * dt;
        // Clouds of snow stay above the ground, so it does not cut them.
        const size = bit.size * (1 + bit.grow * t);
        bit.y = Math.max(bit.name === 'snow' ? size * 0.36 : 0.05, bit.y + bit.vy * dt);
        bit.d += bit.vd * dt;
        bit.turn += bit.spin * dt;
        const fade = Math.min(1, (1 - t) * 1.8) * Math.min(1, bit.age * 24);
        sprites.add(bit.name, bit.x, bit.y, bit.d, size, bit.red, bit.green, bit.blue, bit.strength * fade, bit.add, bit.turn);
      }
    },
  };
}
