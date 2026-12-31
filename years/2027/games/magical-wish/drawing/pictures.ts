import { mirrored, readLine, readOutline, type Line, type Outline } from './lines';

export type PictureName = 'house' | 'lantern' | 'heart' | 'bird';

/** The part of the bird that beats. Its lines and one star move, the two stars beside it stay. */
export interface Wing {
  readonly lines: readonly number[];
  readonly star: number;
  readonly feathers: readonly Line[];
}

/** Everything the light brush needs to know. */
export interface Sketch {
  readonly outline: Outline;
  /** Finer lines that draw themselves when the shape is complete. */
  readonly details: readonly Line[];
  /** Light of the drawn line, from the first star to the last, as "r, g, b". */
  readonly light: readonly [string, string];
  /** Soft clouds of colour inside the shape, from top to bottom, and how strong they are (1 is normal). */
  readonly inside: readonly string[];
  readonly fill?: number;
  /** The first fine line is the edge of a hole. */
  readonly hollow?: boolean;
  readonly wing?: Wing;
}

export interface Picture extends Sketch {
  readonly name: PictureName;
  /** -1 when the picture is seen in a mirror. */
  readonly side: 1 | -1;
  /** Little lights behind windows and glass: x, y and size. */
  readonly lamps: readonly (readonly [number, number, number])[];
}

interface Drawing extends Omit<Picture, 'name' | 'side' | 'outline' | 'details' | 'wing'> {
  outline: string;
  details: string[];
  wing?: Omit<Wing, 'feathers'> & { feathers: string[] };
}

/** See lines.ts for the way these drawings are written. */
const DRAWINGS: Record<PictureName, Drawing> = {
  house: {
    outline: `*0,92 -30,93 *-66,90/ -67,50 -65,14/ -80,11 *-93,2/ -71,-20 *-48,-48 -23,-74 *0,-92/
              23,-74 *48,-48 71,-20 *93,2/ 80,11 65,14/ 67,50 *66,90/ 30,93`,
    details: [
      '-65,14 -32,-24 0,-60/ 32,-24 65,14',
      '-17,91 -17,56 -12,43 0,37 12,43 17,56 17,91',
      '-53,42/ -52,67/ -30,66/ -30,42/ -53,42', '-41,42 -41,66', '-52,54 -30,54',
      '53,42/ 52,67/ 30,66/ 30,42/ 53,42', '41,42 41,66', '52,54 30,54',
      '0,-34 -12,-29 -16,-18 -11,-7 0,-3 11,-7 16,-18 12,-29 0,-34', '0,-33 0,-4', '-15,-18 15,-18',
      '46,-52 45,-86/ 66,-86/ 66,-30', '40,-87 46,-96 56,-98 66,-96 72,-87/ 56,-84 40,-87',
    ],
    light: ['255, 196, 110', '255, 226, 170'],
    inside: ['110, 130, 255', '150, 120, 230', '255, 150, 90', '255, 180, 90'],
    lamps: [[-41, 54, 46], [41, 54, 46], [0, -18, 40], [0, 66, 52]],
  },
  lantern: {
    outline: `*-56,-22/ -46,-10/ -48,30 *-42,82/ -20,88 20,88 *42,82/ 48,30 46,-10/ *56,-22/
              38,-32 24,-46 14,-60 *0,-66/ 16,-72 21,-88 13,-104 *0,-110 -13,-104 -21,-88 -16,-72 0,-66/
              -14,-60 -24,-46 -38,-32`,
    details: [
      '-56,-22 -20,-13 20,-13 56,-22',
      '-45,69 -16,75 16,75 45,69',
      '-42,83/ -52,97/ 52,97/ 42,83',
      '-24,-12 -28,30 -20,74', '24,-12 28,30 20,74',
      '-9,74 -9,50/ 9,50/ 9,74',
      '0,46 -12,36 -12,22 -4,8 0,-4/ 6,10 13,24 12,36 0,46',
      '-20,-38 0,-33 20,-38',
    ],
    light: ['255, 184, 84', '255, 224, 150'],
    inside: ['255, 130, 60', '255, 170, 70', '255, 200, 110', '255, 140, 70'],
    lamps: [[0, 26, 130], [0, 24, 60]],
  },
  heart: {
    outline: `*0,-39/ 7,-57 15,-67 27,-75 *50,-80 72,-73 86,-62 *95,-38 93,-17 85,-1 *62,23 41,42 26,56 13,70 *0,92/
              -13,70 -26,56 -41,42 *-62,23 -85,-1 -93,-17 *-95,-38 -86,-62 -72,-73 *-50,-80 -27,-75 -15,-67 -7,-57`,
    details: ['-77,-28 -74,-46 -62,-58 -50,-62', '-76,-14 -72,-6'],
    light: ['255, 120, 150', '255, 190, 170'],
    inside: ['255, 110, 170', '255, 70, 130', '235, 50, 110', '255, 120, 110'],
    fill: 1.8,
    lamps: [[0, 0, 190]],
  },
  bird: {
    outline: `*88,-20/ 74,-11 68,0 56,20 *30,42 -6,56 -44,50 -74,56 *-112,76/ -104,58 -120,50/ -102,42 -114,28/ -86,24 *-52,4/
              -66,-2 -80,-18/ -70,-24 -84,-44/ -72,-48 -82,-74/ -66,-80 *-58,-108/ -26,-86 0,-58 *12,-28/
              26,-44 48,-50 66,-44 76,-30`,
    details: [
      '-102,58 -78,47 -58,35', '-100,42 -80,36 -62,23', '-52,4 -28,-8 -8,-18 12,-28',
      '57,-33 60,-33', '89,-19 98,-11 111,-9', '96,-12 97,-23 106,-28/ 105,-17 96,-12', '102,-9 110,1 120,1/ 113,-8 102,-9',
    ],
    light: ['130, 214, 255', '210, 246, 255'],
    inside: ['120, 190, 255', '110, 220, 240', '150, 240, 225', '190, 220, 255'],
    lamps: [],
    wing: {
      lines: [3, 4],
      star: 4,
      feathers: ['-70,-24 -46,-25 -20,-22', '-72,-48 -48,-49 -22,-44', '-66,-79 -50,-78 -32,-72', '16,-34 36,-58 42,-84 33,-106/ 16,-92 0,-68'],
    },
  },
};

/** The four pictures in the order of the song. */
export const pictures: readonly Picture[] = (Object.keys(DRAWINGS) as PictureName[]).map((name) => {
  const { outline, details, wing, ...looks } = DRAWINGS[name];
  const drawn = { ...looks, name, side: 1 as const, outline: readOutline(outline), details: details.map(readLine) };
  return wing ? { ...drawn, wing: { ...wing, feathers: wing.feathers.map(readLine) } } : drawn;
});

/** The same picture seen in a mirror, so the way to draw it feels new. */
export function mirrorPicture(picture: Picture): Picture {
  const { outline, details, lamps, wing } = picture;
  return {
    ...picture,
    side: -1,
    outline: { stars: outline.stars.map(({ x, y }) => ({ x: -x, y })), lines: outline.lines.map(mirrored) },
    details: details.map(mirrored),
    lamps: lamps.map(([x, y, size]) => [-x, y, size] as const),
    ...(wing && { wing: { ...wing, feathers: wing.feathers.map(mirrored) } }),
  };
}
