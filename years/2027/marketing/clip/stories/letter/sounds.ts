import type { Cue } from '../../sound/soundtrack';
import { beat, START } from './plan';

export const cues: Cue[] = [
  { name: 'paper', at: 0.12, volume: 0.6 },
  { name: 'seal', at: START.seal, volume: 0.95 },
  { name: 'paper', at: START.seal + 0.32, volume: 0.6 },
  { name: 'sparkle', at: START.games - 0.12, volume: 0.6, pitch: 1.122 },
  ...[0, 1, 2, 3, 4].map((index): Cue => ({ name: 'whoosh', at: START.games + beat(index * 2) - 0.1, volume: 0.42, pan: index % 2 ? 0.4 : -0.4 })),
  { name: 'whoosh', at: START.wish - 0.1, volume: 0.42 },
  { name: 'stamp', at: START.wish + 0.42, volume: 0.6 },
  { name: 'rocket', at: START.finale - 0.75, volume: 0.35, pan: -0.4 },
  { name: 'firework', at: START.finale, volume: 0.62, pan: -0.3 },
  { name: 'sparkle', at: START.finale + 0.05, volume: 0.45, pitch: 1.122 },
  { name: 'firework', at: START.finale + beat(1.5), volume: 0.42, pan: 0.5 },
  { name: 'rocket', at: START.finale + beat(2), volume: 0.24, pan: 0.3 },
  { name: 'firework', at: START.finale + beat(3.2), volume: 0.4, pan: 0.2 },
  { name: 'firework', at: START.finale + beat(4.6), volume: 0.36, pan: -0.5 },
];
