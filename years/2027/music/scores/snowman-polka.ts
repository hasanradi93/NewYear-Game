import type { Song } from '@shared/audio/score';
import recording from '../recordings/snowman-polka.mp3';

/** A clumsy little dance for Wake the Snowman. */
const oomPah = (low: string, chord: string, fifth: string): string => `${low}:1 ${chord}:1? ${fifth}:1 ${chord}:1?`;
const C_BAR = ['C3', 'E4+G4', 'G2'] as const;
const F_BAR = ['F2', 'F4+A4', 'C3'] as const;
const G_BAR = ['G2', 'F4+B4', 'D3'] as const;

export const snowmanPolka: Song = {
  recording,
  title: 'Snowman Polka',
  credit: 'Original, written for The Winter Post 2027',
  bpm: 116,
  beats: 64,
  tracks: [
    {
      instrument: 'clarinet',
      gain: 0.9,
      room: 0.3,
      notes: `
        G5:0.5 E5:0.5 G5:0.5 E5:0.5 C5:1! E5:1 | G5:0.5 E5:0.5 G5:0.5 C6:0.5 G5:2 |
        A5:0.5 F5:0.5 A5:0.5 F5:0.5 C5:1! F5:1 | G5:1.5 F5:0.5 E5:2 |
        F5:0.5 D5:0.5 F5:0.5 D5:0.5 B4:1! D5:1 | E5:0.5 C5:0.5 E5:0.5 G5:0.5 C6:2 |
        A5:0.5 F#5:0.5 A5:0.5 C6:0.5 B5:1 A5:1 | G5:3! -:1 |
        G5:0.5 E5:0.5 G5:0.5 E5:0.5 C5:1! E5:1 | G5:0.5 A5:0.5 Bb5:0.5 G5:0.5 E5:2 |
        A5:0.5 F5:0.5 A5:0.5 C6:0.5 F6:1! C6:1 | Ab5:0.5 F5:0.5 Ab5:0.5 C6:0.5 F6:2 |
        E6:0.5! C6:0.5 G5:0.5 E5:0.5 G5:1 C6:1 | B5:0.5 A5:0.5 G5:0.5 F5:0.5 D5:1 B4:1 |
        C5:0.5 E5:0.5 G5:0.5 B5:0.5 C6:1! G5:1 | C6:2! -:2`,
    },
    {
      instrument: 'pizzicato',
      gain: 0.9,
      pan: 0.15,
      room: 0.25,
      notes: [
        oomPah(...C_BAR), oomPah(...C_BAR), oomPah(...F_BAR), oomPah(...C_BAR),
        oomPah(...G_BAR), oomPah(...C_BAR), oomPah('D3', 'F#4+C5', 'A2'), oomPah(...G_BAR),
        oomPah(...C_BAR), oomPah('C3', 'E4+Bb4', 'G2'), oomPah(...F_BAR), oomPah('F2', 'F4+Ab4', 'C3'),
        oomPah(...C_BAR), oomPah(...G_BAR), oomPah('C3', 'E4+G4', 'G2'), 'C3:1 G2:1 C2:2',
      ].join(' '),
    },
    { instrument: 'drum', gain: 0.34, room: 0.05, notes: 'C3:1 -:1 C3:1? -:1 '.repeat(16) },
    { instrument: 'brush', gain: 0.75, pan: -0.2, room: 0.1, notes: '-:1 C5:1 -:1 C5:0.5 C5:0.5? '.repeat(16) },
    { instrument: 'musicBox', gain: 0.3, pan: -0.3, room: 0.5, notes: '-:28 G5:0.5 A5:0.5 B5:0.5 D6:0.5 G6:2 -:28 C6:0.5 E6:0.5 G6:1 -:2' },
  ],
};
