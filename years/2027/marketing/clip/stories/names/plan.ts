import { beats, SECONDS } from '../../timeline';

/** 30 beats at 120 beats per minute are exactly 15 seconds. */
export const BPM = 120;
export const BEATS = 30;
export const beat = beats(BPM);

/**
 * When each part starts, in seconds. The first part is a film of the game, and its finger already knows the beats:
 * see making/filming/names.mjs. Change both together.
 */
export const START = {
  heart: 0,
  question: beat(3.5),
  letters: beat(8.4),
  /** The letter for Mama turns around, its seal breaks, and the card appears. */
  turn: beat(13.7),
  seal: beat(14.8),
  card: beat(16),
  finale: beat(21),
  /** The last chord. The numbers in the sky shine. */
  chord: beat(25),
  end: SECONDS,
} as const;

/** The three letters and the beats on which they land. */
export const LETTERS = [
  { name: 'For my best friend', lands: beat(9) },
  { name: 'For Grandma', lands: beat(10.5) },
  { name: 'For Mama', lands: beat(12) },
] as const;
