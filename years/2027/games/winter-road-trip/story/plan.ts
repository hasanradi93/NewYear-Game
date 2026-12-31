import type { RandomSource } from '@shared/utilities/random';
import { STOPS } from '../landscape/route';

/** One star on the road. */
export interface StarSpot {
  x: number;
  y: number;
  d: number;
  line: number;
  /** Place in the line: the note it plays rises with it. */
  step: number;
}

export type BumpKind = 'heap' | 'snowman' | 'surprise' | 'ramp' | 'ice' | 'penguins';

export interface BumpSpot {
  kind: BumpKind;
  x: number;
  d: number;
}

export interface Plan {
  readonly stars: StarSpot[];
  readonly bumps: BumpSpot[];
}

const GAP = 5.2;
const EDGE = 2.1;

/**
 * The whole drive, written like a small story. Every line of stars leads somewhere:
 * into a heap of snow, over a ramp, past two snowmen. Sides and curves change with every game.
 */
export function createPlan(random: RandomSource): Plan {
  const stars: StarSpot[] = [];
  const bumps: BumpSpot[] = [];
  let side = random.chance(0.5) ? 1 : -1;
  let at = 0;
  let line = 0;

  const put = (kind: BumpKind, d: number, x: number): void => {
    bumps.push({ kind, d, x });
  };

  /** Stars from the present place to `to`, swinging `wave` times on the way. Returns the end of the line. */
  const follow = (d: number, count: number, to: number, wave = 0): number => {
    const from = at;
    for (let step = 0; step < count; step += 1) {
      const t = step / (count - 1);
      const ease = t * t * (3 - 2 * t);
      const x = from + (to - from) * ease + Math.sin(t * Math.PI * wave) * 1.25 * side * (wave ? 1 : 0);
      stars.push({ x: Math.max(-EDGE, Math.min(EDGE, x)), y: 1, d: d + step * GAP, line, step });
    }
    line += 1;
    at = to;
    return d + (count - 1) * GAP;
  };

  /** A ramp with a bow of stars above it. */
  const leap = (d: number, x: number): void => {
    put('ramp', d, x);
    [1.7, 2.75, 3.2, 2.9, 1.9].forEach((y, step) => stars.push({ x, y, d: d + 3.4 + step * 2.7, line, step }));
    line += 1;
    at = x;
  };

  const other = (reach = 1): number => {
    side = -side;
    return side * EDGE * reach;
  };

  // The forest: learn to steer, laugh, fly.
  put('heap', follow(26, 7, other(0.86)) + 8, at);
  put('snowman', follow(78, 6, other(0.8)) + 9, at);
  follow(124, 4, side * 0.5);
  leap(146, side * 0.5);
  put('penguins', 188, 0);
  put('surprise', follow(202, 7, other(0.8), 1) + 8, at);
  const gap = follow(254, 7, other(0.2)) + 9;
  put('snowman', gap, at - 2);
  put('snowman', gap + 2.5, at + 2);
  follow(306, 4, 0);

  // The village: every star wakes a house.
  put('ice', follow(342, 7, other(0.6)) + 9, at);
  follow(398, 6, other(), 0);
  put('penguins', 447, 0);
  put('surprise', follow(464, 7, other(0.8), 1) + 8, at);
  put('surprise', 514, -at);
  put('snowman', follow(528, 7, other(0.7), 2) + 9, at);
  follow(580, 4, side * 0.3);
  leap(603, side * 0.3);
  put('heap', follow(634, 6, other(0.8)) + 8, at);

  // The hill: lanterns lead home.
  follow(682, 7, other(), 1);
  put('penguins', 736, 0);
  put('surprise', follow(752, 7, other(0.7)) + 8, at);
  put('snowman', follow(804, 7, other(0.8), 1) + 9, at);
  follow(856, 10, 0, 2);

  stars.sort((a, b) => a.d - b.d);
  return { stars: stars.filter((star) => star.d < STOPS.yard - 4), bumps };
}
