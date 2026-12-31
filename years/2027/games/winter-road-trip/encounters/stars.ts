import { clamp, lerp } from '@shared/utilities/math';
import { Matrix4 } from 'three';
import { Herd } from '../rendering/herd';
import type { StarSpot } from '../story/plan';
import type { Play } from '../story/play';
import { toyMaterial } from '../rendering/toy-material';

/** G major pentatonic, the key of the song "Little Red Car", so every star fits the music. */
const SCALE = ['G4', 'A4', 'B4', 'D5', 'E5', 'G5', 'A5', 'B5', 'D6', 'E6', 'G6', 'A6', 'B6', 'D7'];
const SIZE = 1.3;
const NEAR_X = 1.55;
const PULL_X = 2.0;
const PULL_D = 6;

export interface Stars {
  readonly herd: Herd;
  readonly taken: number;
  readonly total: number;
  /** The next star in front of the car that still shines. */
  next(d: number): StarSpot | null;
  /** Lay a later line of stars in front of the car, for players who do not steer yet. */
  invite(d: number, x: number): StarSpot | null;
  update(dt: number, time: number): void;
}

export interface StarEvents {
  onStar(index: number): void;
  /** Every star of one line was caught. */
  onLine(): void;
}

interface Light {
  /** Seconds since it was caught, -1 while it waits. */
  gone: number;
  pull: number;
}

export function createStars({ world, shapes, car, audio, sprites, decals, bits }: Play, spots: StarSpot[], events: StarEvents): Stars {
  const herd = new Herd(shapes.star, toyMaterial(world, { spin: true, shine: 0.4, gloss: 0.5 }), spots.map((spot) => ({ ...spot, scale: SIZE })), 150);
  const states: Light[] = spots.map(() => ({ gone: -1, pull: 0 }));
  const caught = new Map<number, number>();
  const sizes = new Map<number, number>();
  for (const spot of spots) sizes.set(spot.line, (sizes.get(spot.line) ?? 0) + 1);
  const matrix = new Matrix4();
  let taken = 0;

  const place = (index: number, x: number, y: number, d: number, scale: number): void => {
    herd.setMatrix(index, matrix.makeScale(scale, scale, scale).setPosition(x, y, -d));
  };

  const take = (index: number, spot: StarSpot): void => {
    states[index]!.gone = 0;
    taken += 1;
    const line = (caught.get(spot.line) ?? 0) + 1;
    caught.set(spot.line, line);
    // Later lines begin a little higher, so the whole drive climbs towards home.
    const note = Math.min(SCALE.length - 1, spot.step + Math.floor(spot.line / 6));
    audio.note(SCALE[note]!, { instrument: 'celesta', strength: 0.62 });
    audio.note(SCALE[note]!, { instrument: 'musicBox', strength: 0.3 });
    bits.sparkle(car.x, car.y + 1.4, car.d + 1.5, 7, 3.2);
    events.onStar(index);
    if (line === sizes.get(spot.line)) events.onLine();
  };

  return {
    herd,
    get taken() {
      return taken;
    },
    total: spots.length,
    next: (d) => spots.find((spot, index) => spot.d > d && states[index]!.gone < 0) ?? null,
    invite(d, x) {
      const start = spots.findIndex((spot, index) => spot.d > d && spot.step === 0 && states[index]!.gone < 0 && spot.y < 1.5);
      const first = spots[start];
      if (!first) return null;
      const members = spots.filter((spot) => spot.line === first.line);
      const goal = members[members.length - 1]!.x;
      const end = Math.abs(goal - x) < 1.4 ? (x > 0 ? -1.6 : 1.6) : goal;
      members.forEach((spot, step) => {
        const t = step / Math.max(1, members.length - 1);
        spot.x = lerp(x, end, t * t * (3 - 2 * t));
        place(start + step, spot.x, spot.y, spot.d, SIZE);
      });
      return members[members.length - 1]!;
    },
    update(dt, time) {
      const [from, to] = herd.window;
      for (let index = from; index < to; index += 1) {
        const spot = spots[index]!;
        const state = states[index]!;
        if (state.gone >= 0) {
          if (state.gone > 0.3) continue;
          state.gone += dt;
          const t = clamp(state.gone / 0.3);
          place(index, lerp(spot.x, car.x, t), spot.y + t * 2.2, lerp(spot.d, car.d + 1, t), SIZE * (1 + t * 0.4) * (1 - t));
          continue;
        }
        const ahead = spot.d - car.d;
        if (ahead < -6) continue;
        const aside = Math.abs(spot.x - car.x);
        const above = Math.abs(spot.y - 1 - car.y);
        if (ahead < 1.6 && ahead > -1.4 && aside < NEAR_X && above < 1.9) {
          take(index, spot);
          continue;
        }
        if (ahead < PULL_D && ahead > 0 && aside < PULL_X && above < 2.4) {
          state.pull = Math.min(1, state.pull + dt * 5);
          spot.x = lerp(spot.x, car.x, Math.min(1, state.pull * dt * 9));
          place(index, spot.x, spot.y, spot.d, SIZE);
        }
        const twinkle = 0.75 + 0.25 * Math.sin(time * 5 + spot.d);
        sprites.add('glow', spot.x, spot.y + 0.05, spot.d, 2.5, 1, 0.74, 0.3, 0.34 * twinkle);
        if (spot.y < 1.5) decals.add('shadow', spot.x, 0, spot.d, 1.5, 1.2, 0, 0.42, 0.34, 0.5, 0.42);
      }
    },
  };
}
