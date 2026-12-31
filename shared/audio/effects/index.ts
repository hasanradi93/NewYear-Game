import { createRoom } from '../voices';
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

async function record(recipe: EffectRecipe): Promise<AudioBuffer> {
  const ctx = new OfflineAudioContext(2, Math.ceil(recipe.seconds * SAMPLE_RATE), SAMPLE_RATE);
  const out = ctx.createGain();
  out.connect(ctx.destination);
  if (recipe.room) {
    const room = createRoom(ctx, 1.6);
    const wet = ctx.createGain();
    wet.gain.value = recipe.room;
    out.connect(room).connect(wet).connect(ctx.destination);
  }
  recipe.build(ctx, out);
  return ctx.startRendering();
}
