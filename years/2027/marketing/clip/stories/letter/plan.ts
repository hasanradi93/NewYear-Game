import { beats, SECONDS } from '../../timeline';

/** 24 beats at 96 beats per minute are exactly 15 seconds. */
export const BPM = 96;
export const BEATS = 24;
export const beat = beats(BPM);

/** When each part starts, in seconds. */
export const START = { letter: 0, seal: beat(3), games: beat(4), wish: beat(14), finale: beat(16), end: SECONDS } as const;

/** Every game is shown for two beats. */
export const GAME_BEATS = 2;
