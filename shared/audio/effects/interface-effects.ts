import { noise, tone } from '../voices';
import type { EffectRecipe } from './recipe';

/** Sounds of buttons, paper, wax and stamps. */
export const interfaceEffects = {
  tap: {
    seconds: 0.18,
    build(ctx, out) {
      tone(ctx, out, { freq: 540, to: 380, seconds: 0.09, gain: 0.35, type: 'triangle' });
      noise(ctx, out, { seconds: 0.05, gain: 0.14, filter: 'bandpass', freq: 2100 });
    },
  },
  pop: {
    seconds: 0.25,
    build(ctx, out) {
      tone(ctx, out, { freq: 320, to: 880, seconds: 0.11, gain: 0.45 });
      tone(ctx, out, { at: 0.02, freq: 900, to: 1300, seconds: 0.08, gain: 0.12 });
    },
  },
  paper: {
    seconds: 0.7,
    build(ctx, out) {
      noise(ctx, out, { seconds: 0.32, gain: 0.2, filter: 'bandpass', freq: 1700, to: 4200, q: 0.7, attack: 0.08 });
      noise(ctx, out, { at: 0.2, seconds: 0.34, gain: 0.13, filter: 'bandpass', freq: 3800, to: 1500, q: 0.8, attack: 0.05 });
    },
  },
  whoosh: {
    seconds: 0.8,
    build(ctx, out) {
      noise(ctx, out, { seconds: 0.65, gain: 0.3, filter: 'bandpass', freq: 380, to: 1900, q: 1.1, attack: 0.24 });
    },
  },
  seal: {
    seconds: 0.6,
    build(ctx, out) {
      noise(ctx, out, { seconds: 0.05, gain: 0.6, filter: 'bandpass', freq: 2600, q: 0.6 });
      noise(ctx, out, { at: 0.035, seconds: 0.12, gain: 0.4, filter: 'bandpass', freq: 1200, q: 0.7 });
      tone(ctx, out, { freq: 210, to: 90, seconds: 0.16, gain: 0.5, type: 'triangle' });
      for (let i = 0; i < 5; i += 1) {
        noise(ctx, out, { at: 0.08 + i * 0.045, seconds: 0.03, gain: 0.16 - i * 0.02, filter: 'highpass', freq: 3200 });
      }
    },
  },
  stamp: {
    seconds: 0.5,
    build(ctx, out) {
      tone(ctx, out, { freq: 170, to: 62, seconds: 0.22, gain: 0.85 });
      noise(ctx, out, { seconds: 0.07, gain: 0.4, filter: 'lowpass', freq: 1500 });
      noise(ctx, out, { at: 0.1, seconds: 0.08, gain: 0.07, filter: 'highpass', freq: 3000 });
    },
  },
  gentleNo: {
    seconds: 0.45,
    build(ctx, out) {
      tone(ctx, out, { freq: 300, to: 262, seconds: 0.16, gain: 0.3, type: 'triangle' });
      tone(ctx, out, { at: 0.13, freq: 250, to: 205, seconds: 0.24, gain: 0.3, type: 'triangle' });
    },
  },
  click: {
    seconds: 0.2,
    build(ctx, out) {
      noise(ctx, out, { seconds: 0.025, gain: 0.5, filter: 'bandpass', freq: 1900, q: 1.6 });
      tone(ctx, out, { freq: 230, to: 160, seconds: 0.08, gain: 0.45, type: 'triangle' });
      noise(ctx, out, { at: 0.07, seconds: 0.02, gain: 0.22, filter: 'bandpass', freq: 2900, q: 1.6 });
    },
  },
} satisfies Record<string, EffectRecipe>;
