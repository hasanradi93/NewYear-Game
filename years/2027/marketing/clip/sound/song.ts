import type { Score } from '@shared/audio/score';
import { BEATS, BPM } from '../timeline';

/** Fifteen seconds: a quiet music box, a cheerful ride through the games, and the first line of Auld Lang Syne. */
export const clipSong: Score = {
  title: 'The Letter Arrives',
  credit: 'Original, with the first line of Auld Lang Syne (public domain)',
  bpm: BPM,
  // Eight silent beats after the end leave room for the last notes to ring.
  beats: BEATS + 8,
  tracks: [
    {
      instrument: 'musicBox',
      room: 0.5,
      notes: `
        F#5:1! A5:1 D6:1 C#6:0.5 A5:0.5 |
        D6:0.5! E6:0.5 F#6:1 D6:0.5 B5:0.5 A5:1 | B5:0.5! C#6:0.5 D6:1 B5:0.5 G5:0.5 F#5:1 |
        G5:0.5! A5:0.5 B5:0.5 D6:0.5 C#6:1 A5:1 |
        D5:1.5! D5:0.5 D5:1 F#5:1 | E5:1.5! D5:0.5 D5:2!`,
    },
    {
      instrument: 'celesta',
      gain: 0.5,
      room: 0.6,
      notes: `
        -:4 | -:4 | -:4 | -:2 E5:0.5 F#5:0.5 G5:0.5 A5:0.5 |
        D6:1.5! D6:0.5 D6:1 F#6:1 | E6:1.5! D6:0.5 D6:2!`,
    },
    {
      instrument: 'kalimba',
      gain: 0.55,
      pan: 0.2,
      room: 0.4,
      notes: `
        D4:1? A4:1? F#4:1? A4:1? |
        D4:0.5 A4:0.5 F#4:0.5 A4:0.5 B3:0.5 F#4:0.5 D4:0.5 F#4:0.5 | G3:0.5 D4:0.5 B3:0.5 D4:0.5 D4:0.5 A4:0.5 F#4:0.5 A4:0.5 |
        E4:0.5 B4:0.5 G4:0.5 B4:0.5 A3:0.5 E4:0.5 C#4:0.5 E4:0.5 |
        D4:0.5 A4:0.5 F#4:0.5 A4:0.5 D4:0.5 A4:0.5 F#4:0.5 A4:0.5 | A3:0.5 E4:0.5 C#4:0.5 E4:0.5 D4:0.5 A4:0.5 D5:1`,
    },
    {
      instrument: 'pizzicato',
      gain: 0.5,
      pan: -0.25,
      room: 0.3,
      notes: `
        -:4 | -:0.5 F#4+A4:1 F#4+A4:1 D4+F#4:1 D4+F#4:0.5 | -:0.5 B3+D4:1 B3+D4:1 F#4+A4:1 F#4+A4:0.5 |
        -:0.5 G4+B4:1 G4+B4:1 E4+G4:1 E4+G4:0.5 | -:0.5 F#4+A4:1 F#4+A4:1 F#4+A4:1 F#4+A4:0.5 | -:0.5 E4+G4:1 E4+G4:1 -:1.5`,
    },
    {
      instrument: 'pad',
      gain: 0.75,
      room: 0.4,
      notes: `D3+A3+F#4:4 | D3+A3+F#4:2 B2+F#3+D4:2 | G2+D3+B3:2 D3+A3+F#4:2 | E3+G3+B3:2 A2+E3+C#4:2 | D3+A3+F#4:4! | A2+E3+G3:2 D3+A3+F#4:2.4!`,
    },
    {
      instrument: 'bass',
      gain: 0.5,
      room: 0.1,
      notes: `-:4 | D2:1 A2:1 B1:1 F#2:1 | G2:1 D2:1 D2:1 A2:1 | E2:1 B1:1 A1:1 A2:1 | D2:1! A2:1 D2:1 A2:1 | A1:1 E2:1 D2:2!`,
    },
    {
      instrument: 'sleigh',
      gain: 0.7,
      room: 0.25,
      notes: `-:4 | ${'C5:0.5! C5:0.5? '.repeat(20)}`,
    },
    {
      instrument: 'drum',
      gain: 0.5,
      room: 0.1,
      notes: `-:4 | ${'C3:1! C3:1? '.repeat(9)} C3:2!`,
    },
  ],
};
