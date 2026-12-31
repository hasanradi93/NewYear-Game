/** What the sky and the land need to know to follow the story. */
export interface Mood {
  /** How far the sky has turned, in pictures. */
  turn: number;
  /** Strength of the northern lights, 0 to 1. The ending goes a little higher. */
  aurora: number;
  /** A short wave of light that answers every note. */
  pulse: number;
  touch: { x: number; y: number; power: number };
  /** Where everybody looks. */
  focus: { x: number; y: number };
  /** One of the friends points at the sky, 0 to 1. */
  point: number;
  /** How happy the dog is, 0 to 1. */
  joy: number;
  /** The friends lean on each other, 0 to 1. */
  love: number;
  /** Falling snow, 0 to 1. */
  snow: number;
}

/** Northern lights before the first picture, after each picture, and in the end. */
export const AURORA = [0.16, 0.34, 0.54, 0.74, 0.9, 1.2] as const;

export const createMood = (): Mood => ({
  turn: 0, aurora: AURORA[0], pulse: 0, touch: { x: 0, y: 0, power: 0 }, focus: { x: 0, y: 0 }, point: 0, joy: 0, love: 0, snow: 0,
});
