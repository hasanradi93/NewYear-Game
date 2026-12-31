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
