import { beats, SECONDS } from '../../timeline';

/** 25 beats at 100 beats per minute are exactly 15 seconds. The song of the game has the same tempo. */
export const BPM = 100;
export const BEATS = 25;
export const beat = beats(BPM);

/** When each part starts, in seconds. The numbers turn into gold on a beat, and midnight begins with the fifth bar. */
export const START = { theft: 0, swan: beat(4), doughnut: beat(7), sledge: beat(9), last: beat(11), midnight: beat(16), turn: beat(20), end: SECONDS } as const;

/** When the first three numbers appear on the sign. The last one hangs itself on the tower. */
export const FOUND = [beat(6), beat(8), beat(10)] as const;
