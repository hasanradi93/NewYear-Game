import { playEffect, type EffectName } from '@shared/audio/effects';
import type { Score } from '@shared/audio/score';
import { renderSong } from '@shared/audio/song-renderer';
import { createRoom } from '@shared/audio/voices';
import { SECONDS } from '../timeline';

const RATE = 48000;

/** A sound at a certain moment of the story. */
export interface Cue {
  readonly name: EffectName;
  /** In seconds. */
  readonly at: number;
  readonly volume?: number;
  /** 1.122 lifts the C major bells of the platform to D major. */
  readonly pitch?: number;
  readonly pan?: number;
}

/** The complete sound of a story, mixed on this computer. */
export async function mixSoundtrack(song: Score, cues: readonly Cue[]): Promise<AudioBuffer> {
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
  music.buffer = await renderSong(song);
  const level = ctx.createGain();
  level.gain.value = 0.95;
  music.connect(level).connect(master);
  music.start(0);
  const room = createRoom(ctx, 2);
  room.connect(master);
  for (const { name, at, ...options } of cues) await playEffect(ctx, master, () => room, name, { ...options, delay: at });
  return ctx.startRendering();
}
