import { noise, tone } from '../voices';
import type { EffectRecipe } from './recipe';

/** Snow, toys and animals. */
export const worldEffects = {
  boing: {
    seconds: 0.7,
    build(ctx, out) {
      tone(ctx, out, { freq: 150, to: 330, seconds: 0.5, gain: 0.5, type: 'triangle', vibrato: { rate: 15, depth: 0.16 } });
      tone(ctx, out, { freq: 300, to: 640, seconds: 0.3, gain: 0.1, vibrato: { rate: 15, depth: 0.16 } });
    },
  },
  snowPuff: {
    seconds: 0.5,
    build(ctx, out) {
      noise(ctx, out, { seconds: 0.32, gain: 0.5, filter: 'lowpass', freq: 1500, to: 320, attack: 0.008 });
      tone(ctx, out, { freq: 130, to: 60, seconds: 0.16, gain: 0.4 });
    },
  },
  crunch: {
    seconds: 0.25,
    build(ctx, out) {
      for (let i = 0; i < 5; i += 1) {
        noise(ctx, out, { at: i * 0.022, seconds: 0.045, gain: 0.26, filter: 'bandpass', freq: 1300 + Math.random() * 1600, q: 1.2 });
      }
    },
  },
  honk: {
    seconds: 0.5,
    build(ctx, out) {
      for (const at of [0, 0.19]) {
        tone(ctx, out, { at, freq: 466, seconds: 0.14, hold: 0.09, gain: 0.17, type: 'square', attack: 0.01 });
        tone(ctx, out, { at, freq: 587, seconds: 0.14, hold: 0.09, gain: 0.14, type: 'square', attack: 0.01 });
      }
    },
  },
  squeak: {
    seconds: 0.3,
    build(ctx, out) {
      tone(ctx, out, { freq: 1250, to: 1900, seconds: 0.09, gain: 0.22 });
      tone(ctx, out, { at: 0.11, freq: 1700, to: 1200, seconds: 0.1, gain: 0.2 });
    },
  },
  meow: {
    seconds: 0.8,
    build(ctx, out) {
      tone(ctx, out, { freq: 520, to: 780, seconds: 0.2, hold: 0.08, gain: 0.16, type: 'sawtooth', attack: 0.05 });
      tone(ctx, out, { at: 0.17, freq: 800, to: 430, seconds: 0.45, hold: 0.1, gain: 0.15, type: 'sawtooth', attack: 0.04 });
    },
  },
  hoot: {
    seconds: 1.1,
    room: 0.5,
    build(ctx, out) {
      tone(ctx, out, { freq: 370, to: 330, seconds: 0.26, hold: 0.1, gain: 0.4, attack: 0.05 });
      tone(ctx, out, { at: 0.36, freq: 390, to: 300, seconds: 0.5, hold: 0.2, gain: 0.42, attack: 0.06 });
    },
  },
  yip: {
    seconds: 0.4,
    build(ctx, out) {
      tone(ctx, out, { freq: 700, to: 1250, seconds: 0.09, gain: 0.24, type: 'triangle' });
      tone(ctx, out, { at: 0.13, freq: 800, to: 1400, seconds: 0.1, gain: 0.26, type: 'triangle' });
    },
  },
  giggle: {
    seconds: 0.8,
    build(ctx, out) {
      [880, 988, 830, 932, 784].forEach((freq, i) =>
        tone(ctx, out, { at: i * 0.1, freq, to: freq * 0.82, seconds: 0.09, gain: 0.2, type: 'triangle', attack: 0.012 }),
      );
    },
  },
  lantern: {
    seconds: 1,
    room: 0.5,
    build(ctx, out) {
      noise(ctx, out, { seconds: 0.16, gain: 0.13, filter: 'bandpass', freq: 700, to: 1700, attack: 0.04 });
      tone(ctx, out, { at: 0.05, freq: 988, seconds: 0.7, gain: 0.2 });
      tone(ctx, out, { at: 0.05, freq: 1976, seconds: 0.4, gain: 0.06 });
    },
  },
} satisfies Record<string, EffectRecipe>;
