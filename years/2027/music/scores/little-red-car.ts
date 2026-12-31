import type { Song } from '@shared/audio/score';
import recording from '../recordings/little-red-car.mp3';

/** Whistled on the way home, for Home Before Midnight. */
const OFFBEATS = (chords: string[]): string => chords.map((chord) => `-:1 ${chord}:1 -:1 ${chord}:1`).join(' ');
const G = 'B3+D4+G4';
const EM = 'B3+E4+G4';
const C = 'C4+E4+G4';
const D = 'A3+D4+F#4';

export const littleRedCar: Song = {
  recording,
  title: 'Little Red Car',
  credit: 'Original, written for The Winter Post 2027',
  bpm: 126,
  beats: 64,
  tracks: [
    {
      instrument: 'whistle',
      gain: 0.95,
      room: 0.35,
      notes: `
        D5:0.5 G5:0.5 B5:1! A5:0.5 G5:0.5 D5:1 | E5:0.5 G5:0.5 B5:1! A5:0.5 G5:0.5 E5:1 |
        E5:0.5 G5:0.5 C6:1! B5:0.5 A5:0.5 G5:1 | A5:1.5 B5:0.5 A5:2 |
        D5:0.5 G5:0.5 B5:1! A5:0.5 G5:0.5 D5:1 | E5:0.5 G5:0.5 B5:1 D6:0.5! B5:0.5 G5:1 |
        A5:0.5 B5:0.5 C6:1 B5:0.5 A5:0.5 F#5:1 | G5:3! -:1 |
        C6:1! C6:0.5 B5:0.5 C6:1 E6:1 | D6:1 B5:1 G5:2 | C6:1! C6:0.5 B5:0.5 C6:1 E6:1 | D6:3 -:1 |
        D5:0.5 G5:0.5 B5:1! A5:0.5 G5:0.5 D5:1 | E5:0.5 G5:0.5 B5:1 D6:0.5! B5:0.5 G5:1 |
        E6:0.5! D6:0.5 C6:1 B5:0.5 A5:0.5 F#5:1 | G5:2! -:2`,
    },
    {
      instrument: 'pizzicato',
      gain: 0.55,
      pan: 0.25,
      room: 0.3,
      notes: OFFBEATS([G, EM, C, D, G, EM, D, G, C, G, C, D, G, EM, D, G]),
    },
    {
      instrument: 'bass',
      gain: 0.62,
      room: 0.08,
      notes: `
        G2:1 D3:1 B2:1 D3:1 | E2:1 B2:1 G2:1 B2:1 | C3:1 G2:1 E2:1 G2:1 | D3:1 A2:1 F#2:1 A2:1 |
        G2:1 D3:1 B2:1 D3:1 | E2:1 B2:1 G2:1 B2:1 | A2:1 E2:1 D3:1 F#2:1 | G2:1 D3:1 G2:1 B2:1 |
        C3:1 G2:1 E2:1 G2:1 | G2:1 D3:1 B2:1 D3:1 | C3:1 G2:1 E2:1 G2:1 | D3:1 A2:1 F#2:1 A2:1 |
        G2:1 D3:1 B2:1 D3:1 | E2:1 B2:1 G2:1 B2:1 | C3:1 C3:1 D3:1 F#2:1 | G2:1 D3:1 G2:2`,
    },
    { instrument: 'sleigh', gain: 0.5, pan: -0.15, room: 0.15, notes: 'C5:1! C5:0.5? C5:0.5? C5:1 C5:0.5? C5:0.5? '.repeat(16) },
    { instrument: 'brush', gain: 0.7, pan: 0.2, room: 0.1, notes: '-:1 C5:1 -:1 C5:0.75 C5:0.25? '.repeat(16) },
  ],
};
