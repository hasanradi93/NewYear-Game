import type { RandomSource } from '@shared/utilities/random';
import type { Sprite } from '../village/pictures';
import type { MarkName } from '../village/places';

export type Digit = 2 | 0 | 7;

/** The missing year, in the order of the hooks. */
export const YEAR: readonly Digit[] = [2, 0, 2, 7];

/** An ordinary thing that is secretly a number. Distances are in metres, right and down are positive. */
export interface Disguise {
  digit: Digit;
  look: Sprite;
  /** What stands there when the number hides somewhere else. It never looks like a number. */
  instead: Sprite | null;
  place: MarkName;
  /** The middle of the thing, seen from its place. */
  middle: readonly [number, number];
  /** Half width and half height for the finger. */
  wide: number;
  tall: number;
  /** Larger is closer to us. */
  near: number;
  scale?: number;
  /** Hangs and swings instead of standing. */
  hangs?: boolean;
  /** Where its lantern shines, seen from its place. */
  lantern?: readonly [number, number];
}

/** The four parts of the village: the pond, the bakery, the square and the edge of the forest. Each part hides one number. */
export const PARTS: readonly (readonly Disguise[])[] = [
  [
    { digit: 2, look: 'swan', instead: 'duck', place: 'swan', middle: [0.1, -0.5], wide: 0.56, tall: 0.6, near: 4 },
    { digit: 0, look: 'ring', instead: 'skates', place: 'station', middle: [0, -0.8], wide: 0.5, tall: 0.62, near: 6 },
    { digit: 7, look: 'hockey', instead: null, place: 'bench_side', middle: [0.08, -0.74], wide: 0.45, tall: 0.75, near: 6 },
  ],
  [
    { digit: 2, look: 'tail_two', instead: 'tail', place: 'wall_tail', middle: [0.3, -0.24], wide: 0.45, tall: 0.6, near: 5.4, hangs: true },
    { digit: 0, look: 'doughnut', instead: 'cupcake', place: 'sign', middle: [0, 0.68], wide: 0.48, tall: 0.58, near: 5, hangs: true },
    { digit: 7, look: 'cane', instead: 'ginger', place: 'cane', middle: [0.06, -0.7], wide: 0.48, tall: 0.75, near: 6 },
  ],
  [
    { digit: 2, look: 'pipe', instead: 'chimney', place: 'mustard_roof', middle: [0.02, -1], wide: 0.48, tall: 0.62, near: 3, scale: 1.05 },
    { digit: 0, look: 'wreath', instead: 'bells', place: 'mustard_gable', middle: [0, 0], wide: 0.52, tall: 0.62, near: 2.7, scale: 0.94, hangs: true },
    { digit: 7, look: 'lamp', instead: 'lamp_plain', place: 'lamp', middle: [0.02, -0.9], wide: 0.55, tall: 0.9, near: 6, lantern: [-0.29, -1.17] },
  ],
  [
    { digit: 2, look: 'sled', instead: 'gift_red', place: 'sled', middle: [0.05, -0.5], wide: 0.6, tall: 0.6, near: 7 },
    { digit: 0, look: 'tyre', instead: 'birdhouse', place: 'oak_swing', middle: [0, 1.18], wide: 0.48, tall: 0.58, near: 4, hangs: true },
    { digit: 7, look: 'signpost', instead: null, place: 'signpost', middle: [0, -0.8], wide: 0.48, tall: 0.8, near: 6.5 },
  ],
];

/** One number for every part of the village. The same seed always hides them in the same places. */
export function hideNumbers(random: RandomSource): Disguise[] {
  return random.shuffle(YEAR).map((digit, part) => {
    const places = PARTS[part]?.filter((disguise) => disguise.digit === digit) ?? [];
    return random.pick(places);
  });
}

/** Everything that keeps its ordinary look in this game. */
export function ordinaryThings(chosen: readonly Disguise[]): Disguise[] {
  return PARTS.flat().filter((disguise) => disguise.instead && !chosen.includes(disguise));
}
