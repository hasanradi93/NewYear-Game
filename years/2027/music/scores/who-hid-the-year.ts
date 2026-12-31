import type { Song } from '@shared/audio/score';
import recording from '../recordings/who-hid-the-year.mp3';

/** Tiptoes and mischief for Who Hid the New Year? */
export const whoHidTheYear: Song = {
  recording,
  title: 'Who Hid the Year?',
  credit: 'Original, written for The Winter Post 2027',
  bpm: 100,
  beats: 64,
  tracks: [
    {
      instrument: 'celesta',
      gain: 0.95,
      room: 0.5,
      notes: `
        B4:0.5 E5:0.5 G5:0.5 E5:0.5 F#5:1! D#5:1 | E5:2 -:1 B4:1 |
        C5:0.5 E5:0.5 A5:0.5 E5:0.5 G5:1! F#5:1 | F#5:1 D#5:1 B4:2 |
        B4:0.5 E5:0.5 G5:0.5 E5:0.5 B5:1! A5:1 | G5:1 E5:1 C5:2 |
        D#5:0.5 F#5:0.5 A5:0.5 F#5:0.5 D#5:1 B4:1 | E5:3! -:1 |
        D5:0.5 G5:0.5 B5:1! A5:0.5 G5:0.5 D5:1 | F#5:1 A5:1 D5:2 |
        C5:0.5 E5:0.5 A5:1! G5:0.5 E5:0.5 C5:1 | B4:1 E5:1 G5:2 |
        E5:0.5 D5:0.5 C5:1 G4:1 E5:1 | D#5:1 F#5:1 B5:1! A5:1 |
        G5:0.5 F#5:0.5 E5:1 B4:1 G4:1 | E4:3! -:1`,
    },
    {
      instrument: 'pizzicato',
      gain: 0.7,
      pan: -0.2,
      room: 0.3,
      notes: `
        E3:1 -:0.5 B3:0.5? G3:1 B3:1? | E3:1 -:0.5 B3:0.5? G3:1 F#3:1? | A2:1 -:0.5 E3:0.5? C3:1 E3:1? | B2:1 -:0.5 F#3:0.5? A3:1 F#3:1? |
        E3:1 -:0.5 B3:0.5? G3:1 B3:1? | C3:1 -:0.5 G3:0.5? E3:1 G3:1? | B2:1 -:0.5 F#3:0.5? A3:1 F#3:1? | E3:1 B2:1 E3:1 -:1 |
        G2:1 -:0.5 D3:0.5? B3:1 D3:1? | D3:1 -:0.5 A3:0.5? F#3:1 A3:1? | A2:1 -:0.5 E3:0.5? C3:1 E3:1? | E3:1 -:0.5 B3:0.5? G3:1 B3:1? |
        C3:1 -:0.5 G3:0.5? E3:1 G3:1? | B2:1 -:0.5 F#3:0.5? A3:1 F#3:1? | E3:1 G3:1 B3:1 G3:1 | E3:1 B2:1 E2:1 -:1`,
    },
    {
      instrument: 'pad',
      gain: 0.4,
      room: 0.5,
      notes: `
        E3+G3+B3:8 A2+E3+C4:4 B2+F#3+D#4:4 E3+G3+B3:4 C3+G3+E4:4 B2+F#3+A3:4 E3+G3+B3:4
        G2+D3+B3:4 D3+F#3+A3:4 A2+E3+C4:4 E3+G3+B3:4 C3+G3+E4:4 B2+F#3+D#4:4 E3+G3+B3:8`,
    },
    { instrument: 'brush', gain: 0.55, pan: 0.25, room: 0.15, notes: 'C5:0.5? C5:0.5? C5:1 C5:0.5? C5:0.5? C5:1 '.repeat(16) },
  ],
};
