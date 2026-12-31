import { readLine, readOutline } from './lines';
import type { Sketch } from './pictures';

/** Fat friendly numbers. Seven stars each: together exactly as many stars as the four pictures have. */
const NUMBERS = {
  two: `*-42,-34/ -38,-60 -18,-79 *6,-83 33,-73 *44,-48 36,-22 14,4 -5,27 *-9,41/ *42,41/ 43,60 *41,78/ -4,76 *-46,78/
        -45,54 -28,22 -8,-2 10,-24 12,-44 2,-53 -10,-47 -14,-34/`,
  zero: `*0,-83 20,-76 *36,-52 45,-20 *45,18 37,52 *20,75 0,83 *-20,75 -37,52 *-45,18 -45,-20 *-36,-52 -20,-76`,
  seven: `*-44,-80/ 0,-78 *44,-80/ *45,-52/ 28,-18 12,22 *6,80/ -10,82 *-28,80/ -22,36 -8,0 *12,-44/ -16,-46 *-44,-46/`,
};
const HOLE = '0,-50 13,-38 18,-8 17,20 9,42 0,50 -9,42 -17,20 -18,-8 -13,-38 0,-50';

const number = (outline: string, hole?: string): Sketch => ({
  outline: readOutline(outline),
  details: hole ? [readLine(hole)] : [],
  hollow: hole !== undefined,
  fill: 2,
  light: ['255, 194, 92', '255, 232, 168'],
  inside: ['255, 196, 96', '255, 160, 60', '255, 128, 64'],
});

/** Distance between two numbers, in picture units. */
export const PITCH = 104;

export const year2027: readonly Sketch[] = [number(NUMBERS.two), number(NUMBERS.zero, HOLE), number(NUMBERS.two), number(NUMBERS.seven)];
