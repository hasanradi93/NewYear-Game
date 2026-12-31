/** What all stories of the year share: their size, their length, and the places where a story app puts its own things. */
export const WIDTH = 1080;
export const HEIGHT = 1920;
/** Story apps cut longer films into pieces. */
export const SECONDS = 15;

/** Turns beats of the music into seconds. In every story the pictures change on a beat. */
export const beats = (bpm: number) => (count: number): number => (count * 60) / bpm;

/**
 * Story apps cover the top and the bottom of the picture. Words stay between these lines, and the area for the
 * link sticker stays empty in every single frame.
 */
export const SAFE = { top: 270, bottom: 1560 } as const;
export const LINK_AREA = { x: 170, y: 1262, width: 740, height: 190 } as const;
