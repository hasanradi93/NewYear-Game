import type { Song } from '@shared/audio/score';
import recording from '../recordings/first-letter.mp3';

/** The welcome waltz: a music box in a quiet village. */
export const firstLetter: Song = {
  recording,
  title: 'First Letter',
  credit: 'Original, written for The Winter Post 2027',
  bpm: 92,
  beats: 48,
  tracks: [
    {
      instrument: 'musicBox',
      room: 0.55,
      notes: `
        F#5:1! A5:1 D6:1 | C#6:2 A5:1 | B5:1 D6:1 F#6:1 | C#6:3 |
        B5:1 G5:1 B5:1 | A5:2 F#5:1 | G5:1 B5:1 D6:1 | C#6:2 E6:1 |
        F#6:1.5! E6:0.5 D6:1 | E6:2 C#6:1 | D6:1.5 C#6:0.5 B5:1 | C#6:2 A5:1 |
        B5:1 C#6:1 D6:1 | E6:1 C#6:1 A5:1 | D6:3! | -:3`,
    },
    {
      instrument: 'musicBox',
      gain: 0.42,
      pan: -0.2,
      room: 0.5,
      notes: `
        D4:1 A4:1? F#4:1? | A3:1 E4:1? C#4:1? | B3:1 F#4:1? D4:1? | F#3:1 C#4:1? A3:1? |
        G3:1 D4:1? B3:1? | D4:1 A4:1? F#4:1? | E4:1 B4:1? G4:1? | A3:1 E4:1? C#4:1? |
        D4:1 A4:1? F#4:1? | A3:1 E4:1? C#4:1? | B3:1 F#4:1? D4:1? | F#3:1 C#4:1? A3:1? |
        G3:1 D4:1? B3:1? | A3:1 E4:1? C#4:1? | D4:1 A4:1? F#4:1? | D4:1? A4:1? F#5:1?`,
    },
    {
      instrument: 'pad',
      gain: 0.6,
      room: 0.4,
      notes: `
        D3+A3+F#4:3 A2+E3+C#4:3 B2+F#3+D4:3 F#3+A3+C#4:3 G2+D3+B3:3 D3+A3+F#4:3 E3+G3+B3:3 A2+E3+C#4:3
        D3+A3+F#4:3 A2+E3+C#4:3 B2+F#3+D4:3 F#3+A3+C#4:3 G2+D3+B3:3 A2+E3+C#4:3 D3+A3+F#4:6`,
    },
  ],
};
