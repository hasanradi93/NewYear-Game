import type { Song } from '@shared/audio/score';
import recording from '../recordings/lantern-fox.mp3';

/** Small paws in deep snow, for The Secret Winter Box. */
const roll = (a: string, b: string, c: string, d: string): string => `${a}:0.5 ${b}:0.5? ${c}:0.5 ${d}:0.5? ${c}:0.5? ${b}:0.5?`;

export const lanternFox: Song = {
  recording,
  title: 'Lantern Fox',
  credit: 'Original, written for The Winter Post 2027',
  bpm: 96,
  beats: 48,
  tracks: [
    {
      instrument: 'kalimba',
      gain: 0.85,
      room: 0.45,
      notes: [
        roll('A3', 'E4', 'A4', 'C#5'), roll('G#3', 'E4', 'G#4', 'B4'), roll('F#3', 'C#4', 'F#4', 'A4'), roll('D3', 'A3', 'D4', 'F#4'),
        roll('A3', 'E4', 'A4', 'C#5'), roll('E3', 'B3', 'E4', 'G#4'), roll('D3', 'A3', 'D4', 'F#4'), roll('E3', 'B3', 'E4', 'G#4'),
        roll('F#3', 'C#4', 'F#4', 'A4'), roll('C#3', 'G#3', 'C#4', 'E4'), roll('D3', 'A3', 'D4', 'F#4'), roll('A3', 'E4', 'A4', 'C#5'),
        roll('B3', 'F#4', 'B4', 'D5'), roll('E3', 'B3', 'E4', 'G#4'), roll('A3', 'E4', 'A4', 'C#5'), roll('A3', 'E4', 'A4', 'E5'),
      ].join(' '),
    },
    {
      instrument: 'whistle',
      gain: 0.55,
      pan: 0.15,
      room: 0.7,
      notes: `
        E5:2 C#5:1 | B4:3 | A4:1 C#5:1 E5:1 | F#5:3 | E5:2 C#5:1 | B4:2 G#4:1 | A4:1 B4:1 C#5:1 | B4:3 |
        A4:2 C#5:1 | E5:2 G#5:1 | F#5:1 E5:1 D5:1 | C#5:3 | D5:1 F#5:1 B5:1 | G#5:2 E5:1 | A5:3! | -:3`,
    },
    {
      instrument: 'pad',
      gain: 0.45,
      room: 0.5,
      notes: `
        A2+E3+C#4:3 E3+G#3+B3:3 F#3+A3+C#4:3 D3+F#3+A3:3 A2+E3+C#4:3 E3+G#3+B3:3 D3+F#3+A3:3 E3+G#3+B3:3
        F#3+A3+C#4:3 C#3+E3+G#3:3 D3+F#3+A3:3 A2+E3+C#4:3 B2+F#3+D4:3 E3+G#3+B3:3 A2+E3+C#4:6`,
    },
    { instrument: 'musicBox', gain: 0.26, pan: -0.35, room: 0.6, notes: '-:9 F#6:1 A6:1 -:1 -:9 E6:1 G#6:1 -:1 -:9 E6:1 C#6:1 -:1 -:6 A6:1 E6:1 C#6:1 A5:3' },
  ],
};
