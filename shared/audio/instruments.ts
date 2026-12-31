import { noise, tone } from './voices';

/** Play one note: where to send it, when, its frequency, length in seconds and strength 0..1. */
export type Instrument = (
  ctx: BaseAudioContext,
  out: AudioNode,
  at: number,
  freq: number,
  seconds: number,
  strength: number,
) => void;

const musicBox: Instrument = (ctx, out, at, freq, _seconds, v) => {
  const partials = [[1, 0.5, 2.1], [2, 0.13, 1.1], [3.01, 0.07, 0.6], [5.42, 0.035, 0.28], [8.9, 0.012, 0.1]] as const;
  for (const [ratio, gain, length] of partials) {
    if (freq * ratio < 13000) tone(ctx, out, { at, freq: freq * ratio, seconds: length, gain: gain * v, attack: 0.002 });
  }
  noise(ctx, out, { at, seconds: 0.02, gain: 0.05 * v, filter: 'highpass', freq: 5200 });
};

const celesta: Instrument = (ctx, out, at, freq, _seconds, v) => {
  tone(ctx, out, { at, freq, seconds: 1.5, gain: 0.42 * v });
  tone(ctx, out, { at, freq: freq * 2.002, seconds: 0.8, gain: 0.1 * v });
  tone(ctx, out, { at, freq: freq * 4.01, seconds: 0.35, gain: 0.07 * v });
  tone(ctx, out, { at, freq: freq * 0.5, seconds: 0.6, gain: 0.06 * v, type: 'triangle' });
};

const kalimba: Instrument = (ctx, out, at, freq, _seconds, v) => {
  tone(ctx, out, { at, freq, seconds: 1.15, gain: 0.5 * v, attack: 0.003 });
  tone(ctx, out, { at, freq: freq * 2.76, seconds: 0.16, gain: 0.1 * v });
  tone(ctx, out, { at, freq: freq * 5.4, seconds: 0.07, gain: 0.07 * v });
  noise(ctx, out, { at, seconds: 0.03, gain: 0.07 * v, filter: 'bandpass', freq: 1800, q: 1.4 });
};

const pizzicato: Instrument = (ctx, out, at, freq, _seconds, v) => {
  tone(ctx, out, { at, freq, seconds: 0.34, gain: 0.34 * v, type: 'triangle', attack: 0.003 });
  tone(ctx, out, { at, freq: freq * 2, seconds: 0.16, gain: 0.1 * v, type: 'triangle' });
  tone(ctx, out, { at, freq: freq * 3, seconds: 0.07, gain: 0.05 * v });
  noise(ctx, out, { at, seconds: 0.025, gain: 0.08 * v, filter: 'bandpass', freq: 2400, q: 0.9 });
};

const whistle: Instrument = (ctx, out, at, freq, seconds, v) => {
  const length = Math.max(0.16, seconds * 0.94);
  const hold = Math.max(0.02, length * 0.55);
  tone(ctx, out, { at, freq: freq * 0.985, to: freq, seconds: length, hold, gain: 0.3 * v, attack: 0.035, vibrato: { rate: 5.6, depth: 0.006 } });
  tone(ctx, out, { at, freq: freq * 2, seconds: length * 0.7, hold: hold * 0.5, gain: 0.03 * v, attack: 0.04 });
  noise(ctx, out, { at, seconds: length * 0.8, gain: 0.012 * v, filter: 'bandpass', freq: Math.min(freq * 2, 9000), q: 3, attack: 0.03 });
};

const clarinet: Instrument = (ctx, out, at, freq, seconds, v) => {
  const length = Math.max(0.12, seconds * 0.8);
  const hold = length * 0.6;
  tone(ctx, out, { at, freq, seconds: length, hold, gain: 0.24 * v, attack: 0.022 });
  tone(ctx, out, { at, freq: freq * 3, seconds: length, hold, gain: 0.085 * v, attack: 0.026 });
  tone(ctx, out, { at, freq: freq * 5, seconds: length * 0.8, hold: hold * 0.6, gain: 0.03 * v, attack: 0.03 });
};

const pad: Instrument = (ctx, out, at, freq, seconds, v) => {
  const length = seconds + 1.3;
  const hold = Math.max(0.05, seconds - 0.7);
  const soften = ctx.createBiquadFilter();
  soften.type = 'lowpass';
  soften.frequency.value = Math.min(2400, freq * 3.2);
  soften.connect(out);
  for (const cents of [-7, 6]) {
    tone(ctx, soften, { at, freq: freq * 2 ** (cents / 1200), seconds: length, hold, gain: 0.075 * v, type: 'sawtooth', attack: 0.7 });
  }
  tone(ctx, soften, { at, freq, seconds: length, hold, gain: 0.12 * v, attack: 0.6 });
};

const bass: Instrument = (ctx, out, at, freq, seconds, v) => {
  const length = Math.min(0.9, Math.max(0.22, seconds * 0.9));
  tone(ctx, out, { at, freq, seconds: length, gain: 0.5 * v, attack: 0.008 });
  tone(ctx, out, { at, freq: freq * 2, seconds: length * 0.7, gain: 0.16 * v, type: 'triangle', attack: 0.006 });
};

const sleigh: Instrument = (ctx, out, at, _freq, _seconds, v) => {
  for (const [delay, level] of [[0, 1], [0.035, 0.5], [0.075, 0.28]] as const) {
    noise(ctx, out, { at: at + delay, seconds: 0.11, gain: 0.16 * v * level, filter: 'bandpass', freq: 7600, q: 5 });
    noise(ctx, out, { at: at + delay, seconds: 0.07, gain: 0.1 * v * level, filter: 'bandpass', freq: 10400, q: 7 });
  }
};

const brush: Instrument = (ctx, out, at, _freq, _seconds, v) => {
  noise(ctx, out, { at, seconds: 0.09, gain: 0.09 * v, filter: 'highpass', freq: 6200, attack: 0.012 });
};

const drum: Instrument = (ctx, out, at, _freq, _seconds, v) => {
  tone(ctx, out, { at, freq: 128, to: 46, seconds: 0.24, gain: 0.6 * v, attack: 0.003 });
};

export const instruments = { musicBox, celesta, kalimba, pizzicato, whistle, clarinet, pad, bass, sleigh, brush, drum };

export type InstrumentName = keyof typeof instruments;
