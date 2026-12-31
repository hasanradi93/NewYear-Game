import type { Cue } from '../../sound/soundtrack';
import { beat, FOUND, START } from './plan';

/** 1.498 lifts the C major bells of the platform to the key of the party, G major. */
const TO_G = 1.498;

/** A number is found: the disguise jumps, turns into gold and lands on the sign. Every find sounds a little higher. */
const find = (at: number, step: number): Cue[] => [
  { name: 'boing', at: at - 0.42, volume: 0.3 },
  { name: 'squeak', at: at - 0.05, volume: 0.32, pan: step % 2 ? 0.4 : -0.3 },
  { name: 'collect', at, volume: 0.75, pitch: [1, 1.122, 1.26, 1.498][step] ?? 1 },
];

export const cues: Cue[] = [
  { name: 'giggle', at: 0.05, volume: 0.6, pan: 0.2 },
  { name: 'squeak', at: 0.42, volume: 0.5, pan: 0.3 },
  { name: 'whoosh', at: 0.5, volume: 0.55, pan: 0.4 },
  { name: 'giggle', at: beat(2.5), volume: 0.5, pan: 0.7 },
  ...FOUND.flatMap(find),
  ...find(START.last + 0.62, 3),
  { name: 'whoosh', at: START.last + 1.1, volume: 0.5 },
  ...[12, 13, 14, 14.5, 15, 15.5].map((count): Cue => ({ name: 'click', at: beat(count), volume: 0.5 })),
  { name: 'chime', at: START.midnight, volume: 0.9, pitch: 1 },
  { name: 'firework', at: START.midnight + 0.3, volume: 0.5, pan: 0.3 },
  { name: 'giggle', at: START.midnight + 0.6, volume: 0.4, pan: -0.2 },
  { name: 'chime', at: beat(18), volume: 0.55, pitch: 1 },
  { name: 'firework', at: beat(18), volume: 0.42, pan: -0.4 },
  { name: 'firework', at: beat(19), volume: 0.36, pan: 0.5 },
  { name: 'pop', at: START.turn, volume: 0.5, pan: 0.4 },
  { name: 'giggle', at: START.turn + 0.45, volume: 0.6, pan: 0.4 },
  { name: 'firework', at: beat(22), volume: 0.36, pan: -0.3 },
  { name: 'sparkle', at: beat(24), volume: 0.5, pitch: TO_G },
];
