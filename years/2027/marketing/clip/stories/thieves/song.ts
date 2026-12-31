import type { Score } from '@shared/audio/score';
import { BEATS, BPM } from './plan';

/** Fifteen seconds of mischief: tiptoes, a search that climbs higher and higher, and a party in the snow. */
export const song: Score = {
  title: 'Who Hid the Year? (short)',
  credit: 'Original, from the song of the game',
  bpm: BPM,
  // Seven silent beats after the end leave room for the last notes to ring.
  beats: BEATS + 7,
  tracks: [
    {
      instrument: 'celesta',
      gain: 0.9,
      room: 0.45,
      notes: `
        B4:0.5 E5:0.5 G5:0.5 E5:0.5 F#5:1! D#5:1 |
        E5:0.5 G5:0.5 B5:0.5 G5:0.5 E5:1! B4:1 | C5:0.5 E5:0.5 A5:0.5 E5:0.5 G5:1! F#5:1 |
        B4:0.5 C5:0.5 C#5:0.5 D5:0.5 D#5:0.5 E5:0.5 F5:0.5 F#5:0.5! |
        G5:1! B5:0.5 D6:0.5 B5:1! G5:1 | C6:0.5! B5:0.5 A5:0.5 G5:0.5 A5:0.5! B5:0.5 A5:0.5 F#5:0.5 | G5+B5+D6:1!`,
    },
    {
      instrument: 'whistle',
      gain: 0.62,
      pan: 0.15,
      room: 0.35,
      notes: `-:16 | D5:0.75 E5:0.25 D5:0.5 B4:0.5 D5:1! G5:1 | E5:0.75 F#5:0.25 G5:0.5 E5:0.5 D5:1! F#5:1 | G5:0.9!`,
    },
    {
      instrument: 'clarinet',
      gain: 0.5,
      pan: 0.2,
      room: 0.25,
      notes: `
        -:2 B3:0.5? A3:0.5? G3:0.5 F#3:0.5 | E3:0.5! -:1.5 E3:0.5? G3:0.5? B3:0.5 -:0.5 | A3:0.5! -:1.5 A3:0.5? C4:0.5? B3:0.5 -:0.5 |
        G3:0.5 -:0.5 A3:0.5 -:0.5 B3:0.5 C4:0.5 C#4:0.5 D4:0.5! |
        G3+B3:0.5! -:0.5 D4:0.5 -:0.5 G3+B3:0.5 -:0.5 D4:0.5 -:0.5 | C4+E4:0.5! -:0.5 A3:0.5 -:0.5 D4+F#4:0.5 -:0.5 A3:0.5 -:0.5 | G3+B3+D4:0.8!`,
    },
    {
      instrument: 'pizzicato',
      gain: 0.85,
      pan: -0.2,
      room: 0.25,
      notes: `
        E3:1! -:0.5 B3:0.5? G3:1 B3:1? | E3:1! -:0.5 B3:0.5? G3:1 F#3:1? | A2:1! -:0.5 E3:0.5? C4:1 B3:1? |
        B2:0.5! B3:0.5 B2:0.5 B3:0.5 B2:0.5! B3:0.5 B2:0.5! B3:0.5 |
        G3+B3+D4:0.5! D3:0.5 G3+B3+D4:0.5 D3:0.5 G3+B3+D4:0.5! D3:0.5 G3+B3+D4:0.5 D3:0.5 |
        C3+E3+G3:0.5! G3:0.5 A3+C4+E4:0.5 E3:0.5 D3+F#3+A3:0.5! A3:0.5 D3+F#3+C4:0.5 A3:0.5 | G2+D3+B3:1!`,
    },
    { instrument: 'pad', gain: 0.5, room: 0.4, notes: `E3+G3+B3:4? E3+G3+B3:4? A2+E3+C4:4? B2+F#3+A3:4 G2+D3+B3:4! C3+E3+G3:2 D3+F#3+A3:2 G2+D3+B3:2!` },
    { instrument: 'bass', gain: 0.55, room: 0.1, notes: `-:12 | B1:0.5? B1:0.5? B1:0.5 B1:0.5 B1:0.5 B1:0.5 B1:0.5! B1:0.5! | G2:1! D2:1 G2:1 D2:1 | C2:1! A1:1 D2:1 D2:1 | G1:1!` },
    { instrument: 'brush', gain: 0.6, pan: 0.25, room: 0.15, notes: `${'C5:0.5? C5:0.5? C5:1 '.repeat(8)}${'C5:0.5 C5:0.5? '.repeat(8)}` },
    { instrument: 'sleigh', gain: 0.75, room: 0.25, notes: `-:16 ${'C5:0.5! C5:0.5? '.repeat(9)}` },
    { instrument: 'drum', gain: 0.6, room: 0.1, notes: `-:12 | C3:1 C3:1 C3:0.5 C3:0.5 C3:0.5! C3:0.5! | ${'C3:1! C3:1? '.repeat(4)} C3:1!` },
  ],
};
