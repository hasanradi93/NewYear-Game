import type { Cue } from '../../sound/soundtrack';
import { beat, LETTERS, START } from './plan';

/** Bells of the platform sound in C. These numbers bring them to F, the key of this song. */
const TO_F = 1.335;
/** The big clock strikes an F. */
const CLOCK = 0.891;

export const cues: Cue[] = [
  // The heart is closed.
  { name: 'discover', at: beat(7.5), volume: 0.3, pitch: TO_F },
  ...LETTERS.flatMap(({ lands }, index): Cue[] => {
    const pan = [0.35, -0.35, 0][index] ?? 0;
    return [
      { name: 'whoosh', at: lands - 0.4, volume: 0.3, pan },
      { name: 'paper', at: lands - 0.04, volume: 0.5, pan },
      { name: 'stamp', at: lands, volume: 0.24, pan },
    ];
  }),
  { name: 'whoosh', at: START.turn, volume: 0.34 },
  { name: 'seal', at: START.seal, volume: 0.9 },
  { name: 'paper', at: START.seal + 0.3, volume: 0.55 },
  { name: 'gift', at: START.card - 0.3, volume: 0.42 },
  { name: 'stamp', at: START.card + 0.42, volume: 0.45 },
  { name: 'rocket', at: START.finale - 0.7, volume: 0.22, pan: -0.4 },
  { name: 'chime', at: START.finale, volume: 0.5, pitch: CLOCK },
  { name: 'firework', at: START.finale, volume: 0.4, pan: -0.3 },
  { name: 'chime', at: beat(23), volume: 0.36, pitch: CLOCK },
  { name: 'firework', at: beat(23), volume: 0.28, pan: 0.5 },
  { name: 'chime', at: START.chord, volume: 0.46, pitch: CLOCK },
  { name: 'sparkle', at: START.chord, volume: 0.42, pitch: TO_F },
  { name: 'firework', at: START.chord, volume: 0.34, pan: 0.2 },
  { name: 'chime', at: beat(27), volume: 0.28, pitch: CLOCK },
  { name: 'firework', at: beat(27), volume: 0.24, pan: -0.5 },
];
