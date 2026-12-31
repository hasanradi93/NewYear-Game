import type { Score } from '@shared/audio/score';
import { BEATS, BPM } from './plan';

/**
 * A short Auld Lang Syne for a quiet night. In the first two lines every note is a star of the heart.
 * Then the letters arrive with more voices, and the last line brings the bells.
 */
export const nightSong: Score = {
  title: 'Who Are You Thinking Of?',
  credit: 'Auld Lang Syne (traditional, public domain), arranged for this story',
  bpm: BPM,
  // Eight silent beats after the end leave room for the last notes to ring.
  beats: BEATS + 8,
  tracks: [
    {
      instrument: 'musicBox',
      room: 0.6,
      notes: `
        -:0.5 C5:0.5? | F5:1.5 F5:0.5? F5:1? A5:1? | G5:1.5 F5:0.5? G5:1? A5:1? | F5:1.5 F5:0.5 A5:1 C6:1 | D6:3! D6:1 |
        C6:1.5! A5:0.5 A5:1 F5:1 | F5:1.5! D5:0.5 D5:1 C5:1 | F5:5!`,
    },
    {
      instrument: 'celesta',
      gain: 0.62,
      room: 0.6,
      notes: `
        -:0.5 C5:0.5? | F5:1.5? F5:0.5? F5:1? A5:1? | G5:1.5? F5:0.5? G5:1? A5:1? | C5:1.5 C5:0.5 F5:1 A5:1 | Bb5:3 Bb5:1 |
        A5:1.5 F5:0.5 F5:1 C5:1 | D6:1.5! Bb5:0.5 Bb5:1 G5:1 | F4:0.17? C5:0.17? F5:0.17? A5:0.17 C6:0.17 F6:0.17 A6:0.17 C7:2`,
    },
    {
      instrument: 'kalimba',
      gain: 0.5,
      pan: 0.22,
      room: 0.45,
      notes: `
        -:1 | F4:1? A4:1? C5:1? A4:1? | E4:1? G4:1? C5:1? G4:1? |
        F4:0.5 A4:0.5 C5:0.5 A4:0.5 F4:0.5 A4:0.5 C5:0.5 A4:0.5 | Bb3:0.5 F4:0.5 Bb4:0.5 F4:0.5 D4:0.5 F4:0.5 Bb4:0.5 F4:0.5 |
        F4:0.5 A4:0.5 C5:0.5 A4:0.5 D4:0.5 A4:0.5 D5:0.5 A4:0.5 | G4:0.5 Bb4:0.5 D5:0.5 Bb4:0.5 E4:0.5 G4:0.5 C5:0.5 Bb4:0.5 |
        F4:0.5 A4:0.5 C5:0.5 F5:0.5 A4:0.5 C5:0.5 F5:1`,
    },
    {
      instrument: 'pad',
      gain: 0.85,
      room: 0.5,
      notes: `
        F3+C4:1? | F3+C4+A4:4? | E3+C4+G4:2? E3+C4+Bb4:2? | F3+C4+A4:4 | Bb2+F3+D4:4! |
        F3+C4+A4:2! D3+A3+F4:2 | G2+D3+Bb3+F4:2! C3+E3+Bb3+G4:2! | F2+C3+A3+F4:4!`,
    },
    {
      instrument: 'bass',
      gain: 0.42,
      room: 0.1,
      notes: `-:1 | F2:4? | C2:4? | F2:2 A2:2 | Bb2:3 A2:1 | F2:2! D2:2 | G2:2! C2:2! | F2:2! C2:1 F2:2`,
    },
    {
      instrument: 'sleigh',
      gain: 0.4,
      pan: -0.2,
      room: 0.3,
      notes: `-:9 | ${'C5:1? '.repeat(12)} | ${'C5:0.5! C5:0.5? '.repeat(4)} C5:1! C5:1? C5:1? C5:1?`,
    },
    {
      instrument: 'drum',
      gain: 0.34,
      room: 0.15,
      notes: `-:9 | C3:2? C3:2? | C3:2? C3:2? | C3:2 C3:2? | C3:1! C3:1? C3:1 C3:1? | C3:2!`,
    },
  ],
};
