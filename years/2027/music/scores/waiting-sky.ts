import type { Song } from '@shared/audio/score';
import recording from '../recordings/waiting-sky.mp3';

/**
 * A quiet sky for The Song of the Stars. Only open notes of F, so every note
 * the player adds from Auld Lang Syne sounds right at any moment.
 */
export const waitingSky: Song = {
  recording,
  title: 'Waiting Sky',
  credit: 'Original, written for The Winter Post 2027',
  bpm: 60,
  beats: 32,
  tracks: [
    { instrument: 'pad', gain: 1, room: 0.8, notes: 'F2+C3+F3:8 F2+C3+G3:8 F2+D3+F3:8 F2+C3+G3:8' },
    { instrument: 'pad', gain: 0.5, pan: 0.3, room: 0.9, notes: 'C4+F4:6? -:2 C4+G4:6? -:2 D4+F4:6? -:2 C4+F4:6? -:2' },
    { instrument: 'musicBox', gain: 0.2, pan: -0.4, room: 1, notes: '-:3 F6:1? -:5 C6:1? -:6 G6:1? -:4 F6:1? -:5 C6:1? -:4' },
  ],
};
