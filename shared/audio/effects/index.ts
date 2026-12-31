import type { PlayOptions } from '../game-audio';
import { celebrationEffects } from './celebration-effects';
import { interfaceEffects } from './interface-effects';
import type { EffectRecipe } from './recipe';
import { worldEffects } from './world-effects';

const recipes = { ...interfaceEffects, ...celebrationEffects, ...worldEffects };

export type EffectName = keyof typeof recipes;

export const effectNames = Object.keys(recipes) as EffectName[];

const SAMPLE_RATE = 44100;
const cache = new Map<EffectName, Promise<AudioBuffer>>();

/** Record an effect the first time it is needed, then reuse the recording. */
export function effectBuffer(name: EffectName): Promise<AudioBuffer> {
  const known = cache.get(name);
  if (known) return known;
  const recording = record(recipes[name]);
  cache.set(name, recording);
  return recording;
}

function record(recipe: EffectRecipe): Promise<AudioBuffer> {
  const ctx = new OfflineAudioContext(2, Math.ceil(recipe.seconds * SAMPLE_RATE), SAMPLE_RATE);
  recipe.build(ctx, ctx.destination);
  return ctx.startRendering();
}

/**
 * Play a recorded effect into `out`. Effects that need echo send a part of their sound to `room`.
 * All effects share this one room, because building a room can stop a small phone for a moment.
 */
export async function playEffect(ctx: BaseAudioContext, out: AudioNode, room: () => AudioNode | null, name: EffectName, options: PlayOptions = {}): Promise<void> {
  const buffer = await effectBuffer(name);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.playbackRate.value = options.pitch ?? 1;
  const gain = ctx.createGain();
  gain.gain.value = options.volume ?? 1;
  const pan = ctx.createStereoPanner();
  pan.pan.value = Math.max(-1, Math.min(1, options.pan ?? 0));
  source.connect(gain).connect(pan).connect(out);
  const recipe: EffectRecipe = recipes[name];
  const echo = recipe.room ? room() : null;
  if (recipe.room && echo) {
    const send = ctx.createGain();
    send.gain.value = recipe.room;
    pan.connect(send).connect(echo);
  }
  source.start(ctx.currentTime + (options.delay ?? 0));
}
