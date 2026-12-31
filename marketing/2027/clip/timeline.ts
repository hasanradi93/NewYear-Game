/** The clip in numbers: 24 beats at 96 beats per minute are exactly 15 seconds. */
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const BPM = 96;
export const BEATS = 24;

export const beat = (count: number): number => (count * 60) / BPM;
export const SECONDS = beat(BEATS);

/** When each part starts, in seconds. */
export const START = { letter: 0, seal: beat(3), games: beat(4), wish: beat(14), finale: beat(16), end: SECONDS } as const;

/** Every game is shown for two beats. */
export const GAME_BEATS = 2;

/**
 * Story apps cover the top and the bottom of the picture. Words stay between these lines, and the area for the
 * link sticker stays empty in every single frame.
 */
export const SAFE = { top: 270, bottom: 1560 } as const;
export const LINK_AREA = { x: 170, y: 1262, width: 740, height: 190 } as const;
