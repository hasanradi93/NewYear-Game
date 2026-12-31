import '@shared/styles/tokens.css';
import { toWav } from '@shared/audio/wav';
import type { Ctx } from './painting/paint';
import { mixSoundtrack } from './sound/soundtrack';
import { stories, type StoryName } from './stories/story';
import { SECONDS } from './timeline';

/** The address says which story to show: ?story=letter, ?story=thieves or ?story=names. */
const wanted = new URLSearchParams(location.search).get('story') ?? 'letter';
const story = await stories[wanted in stories ? (wanted as StoryName) : 'letter']();

const canvas = document.querySelector('canvas')!;
const ctx = canvas.getContext('2d') as Ctx;
const fonts = ["700 90px 'Sansita Swashed'", "800 30px 'Alegreya Sans'"].map((font) => document.fonts.load(font));
const ready = Promise.all([story.prepare(), ...fonts]).then(([draw]) => async (t: number): Promise<void> => {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  await draw(ctx, t);
});
void ready.then((draw) => draw(0));

/** The scripts in `making/` drive the clip through this object. */
const clip = {
  seconds: SECONDS,
  poster: story.poster,
  ready: () => ready.then(() => true),
  frame: async (t: number, quality = 0.97): Promise<string> => {
    await (await ready)(t);
    return canvas.toDataURL('image/jpeg', quality).slice(23);
  },
  picture: async (t: number): Promise<string> => {
    await (await ready)(t);
    return canvas.toDataURL('image/png').slice(22);
  },
  sound: async () => toWav(await mixSoundtrack(story.song, story.cues)),
};
declare global {
  interface Window {
    clip: typeof clip;
  }
}
window.clip = clip;

// Open this page in a browser and press the picture to watch the story.
canvas.addEventListener('click', () => {
  const start = performance.now();
  const step = async (now: number): Promise<void> => {
    const t = Math.max(0, now - start) / 1000;
    await (await ready)(Math.min(t, SECONDS - 0.01));
    if (t < SECONDS) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
});
