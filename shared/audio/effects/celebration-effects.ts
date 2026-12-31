import { instruments } from '../instruments';
import { noteToFrequency } from '../score';
import { noise, tone } from '../voices';
import type { EffectRecipe } from './recipe';

const bell = (ctx: BaseAudioContext, out: AudioNode, note: string, at: number, strength: number): void =>
  instruments.celesta(ctx, out, at, noteToFrequency(note), 1, strength);

/** Magic, gifts and fireworks. */
export const celebrationEffects = {
  sparkle: {
    seconds: 1.6,
    room: 0.6,
    build(ctx, out) {
      ['G5', 'C6', 'E6', 'G6', 'C7'].forEach((note, i) => bell(ctx, out, note, i * 0.055, 0.5 - i * 0.05));
      noise(ctx, out, { seconds: 0.5, gain: 0.05, filter: 'highpass', freq: 7000, attack: 0.1 });
    },
  },
  collect: {
    seconds: 1.1,
    room: 0.4,
    build(ctx, out) {
      bell(ctx, out, 'C6', 0, 0.75);
      bell(ctx, out, 'G6', 0.07, 0.5);
    },
  },
  discover: {
    seconds: 2.2,
    room: 0.7,
    build(ctx, out) {
      ['C5', 'E5', 'G5', 'B5', 'E6'].forEach((note, i) => bell(ctx, out, note, i * 0.09, 0.62));
      tone(ctx, out, { freq: 196, seconds: 1.4, gain: 0.14, attack: 0.2, type: 'triangle' });
    },
  },
  gift: {
    seconds: 2.4,
    room: 0.6,
    build(ctx, out) {
      noise(ctx, out, { seconds: 0.35, gain: 0.25, filter: 'bandpass', freq: 900, to: 3600, attack: 0.1 });
      tone(ctx, out, { at: 0.22, freq: 180, to: 520, seconds: 0.18, gain: 0.4 });
      ['F5', 'A5', 'C6', 'F6', 'A6', 'C7'].forEach((note, i) => bell(ctx, out, note, 0.32 + i * 0.07, 0.6));
    },
  },
  fanfare: {
    seconds: 3.2,
    room: 0.6,
    build(ctx, out) {
      const steps = [['C5', 0], ['F5', 0.16], ['A5', 0.32], ['C6', 0.48], ['A5', 0.72], ['C6', 0.86]] as const;
      for (const [note, at] of steps) {
        instruments.clarinet(ctx, out, at, noteToFrequency(note), 0.26, 0.55);
        bell(ctx, out, note, at, 0.6);
      }
      for (const note of ['F4', 'A4', 'C5', 'F5', 'F6']) {
        bell(ctx, out, note, 1.12, 0.6);
        instruments.pad(ctx, out, 1.05, noteToFrequency(note), 1, 0.7);
      }
    },
  },
  rocket: {
    seconds: 1.1,
    build(ctx, out) {
      tone(ctx, out, { freq: 520, to: 1500, seconds: 0.85, gain: 0.07, attack: 0.08, vibrato: { rate: 17, depth: 0.02 } });
      noise(ctx, out, { seconds: 0.9, gain: 0.09, filter: 'bandpass', freq: 900, to: 2600, q: 1.2, attack: 0.1 });
    },
  },
  firework: {
    seconds: 2,
    room: 0.55,
    build(ctx, out) {
      tone(ctx, out, { freq: 120, to: 38, seconds: 0.5, gain: 0.75, attack: 0.002 });
      noise(ctx, out, { seconds: 0.7, gain: 0.42, filter: 'lowpass', freq: 1800, to: 240 });
      for (let i = 0; i < 22; i += 1) {
        const at = 0.16 + Math.random() * 0.9;
        noise(ctx, out, { at, seconds: 0.04, gain: 0.12 * (1.2 - at), filter: 'highpass', freq: 4200 + Math.random() * 3000 });
      }
    },
  },
  chime: {
    seconds: 3.4,
    room: 0.7,
    build(ctx, out) {
      for (const [ratio, gain, seconds] of [[0.5, 0.2, 3], [1, 0.4, 3], [1.19, 0.2, 2], [2, 0.18, 1.6], [2.74, 0.1, 1]] as const) {
        tone(ctx, out, { freq: 392 * ratio, seconds, gain });
      }
      noise(ctx, out, { seconds: 0.04, gain: 0.2, filter: 'bandpass', freq: 2500 });
    },
  },
} satisfies Record<string, EffectRecipe>;
