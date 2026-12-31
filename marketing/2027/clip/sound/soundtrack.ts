import { playEffect, type EffectName } from '@shared/audio/effects';
import { renderSong } from '@shared/audio/song-renderer';
import { createRoom } from '@shared/audio/voices';
import { clipSong } from './song';
import { beat, SECONDS, START } from '../timeline';

const RATE = 48000;

interface Cue {
  name: EffectName;
  at: number;
  volume?: number;
  /** 1.122 lifts the C major bells of the platform to the key of the clip, D major. */
  pitch?: number;
  pan?: number;
}

const CUES: Cue[] = [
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

/** The complete sound of the clip, mixed on this computer. */
export async function mixSoundtrack(): Promise<AudioBuffer> {
  const ctx = new OfflineAudioContext(2, Math.round(SECONDS * RATE), RATE);
  const master = ctx.createGain();
  master.gain.setValueAtTime(1, SECONDS - 0.7);
  master.gain.linearRampToValueAtTime(0.0001, SECONDS);
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -8;
  limiter.ratio.value = 8;
  limiter.attack.value = 0.003;
  master.connect(limiter).connect(ctx.destination);

  const music = ctx.createBufferSource();
  music.buffer = await renderSong(clipSong);
  const level = ctx.createGain();
  level.gain.value = 0.95;
  music.connect(level).connect(master);
  music.start(0);
  const room = createRoom(ctx, 2);
  room.connect(master);
  for (const { name, at, ...options } of CUES) await playEffect(ctx, master, () => room, name, { ...options, delay: at });
  return ctx.startRendering();
}

/** A 16-bit WAV file as base64 text, so a script outside the browser can save it. */
export function toWav(buffer: AudioBuffer): string {
  const frames = buffer.length;
  const bytes = new DataView(new ArrayBuffer(44 + frames * 4));
  const word = (at: number, text: string): void => [...text].forEach((letter, index) => bytes.setUint8(at + index, letter.charCodeAt(0)));
  word(0, 'RIFF');
  bytes.setUint32(4, 36 + frames * 4, true);
  word(8, 'WAVEfmt ');
  bytes.setUint32(16, 16, true);
  bytes.setUint16(20, 1, true);
  bytes.setUint16(22, 2, true);
  bytes.setUint32(24, buffer.sampleRate, true);
  bytes.setUint32(28, buffer.sampleRate * 4, true);
  bytes.setUint16(32, 4, true);
  bytes.setUint16(34, 16, true);
  word(36, 'data');
  bytes.setUint32(40, frames * 4, true);
  const channels = [buffer.getChannelData(0), buffer.getChannelData(1)];
  for (let frame = 0; frame < frames; frame += 1) {
    channels.forEach((channel, side) => bytes.setInt16(44 + frame * 4 + side * 2, Math.max(-1, Math.min(1, channel[frame] ?? 0)) * 32767, true));
  }
  let text = '';
  const all = new Uint8Array(bytes.buffer);
  for (let start = 0; start < all.length; start += 32768) text += String.fromCharCode(...all.subarray(start, start + 32768));
  return btoa(text);
}
