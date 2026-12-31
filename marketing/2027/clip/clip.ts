import seal from '@shared/assets/seal.webp';
import '@shared/styles/tokens.css';
import { loadImage } from '@shared/game-engine/images';
import { paintCard } from '@shared/sharing/card-painter';
import { edition } from '../../../years/2027/configuration/edition';
import closeness from './assets/finale-depth.webp';
import finalePicture from './assets/finale.webp';
import welcomePicture from './assets/welcome.webp';
import { createBackdrop } from './painting/backdrop';
import { drawCards, type GameStrip } from './scenes/cards';
import { createFinale } from './scenes/finale';
import { drawLetter } from './scenes/letter';
import { drawNight } from './painting/night';
import { glow, part, type Ctx } from './painting/paint';
import { drawSnow } from './painting/snow';
import { toWav } from '@shared/audio/wav';
import { mixSoundtrack } from './sound/soundtrack';
import { beat, HEIGHT, SECONDS, START, WIDTH } from './timeline';
import { drawWish } from './scenes/wish';
import { drawWords } from './painting/words';

/** Pictures of the real games, made by record-games.mjs. A game without a recording shows its painting. */
async function loadStrips(): Promise<GameStrip[]> {
  const found = import.meta.glob<string>('./frames/*/*.jpg', { import: 'default', query: '?url', eager: true });
  return Promise.all(edition.games.map(async (game) => {
    const urls = Object.keys(found).filter((path) => path.includes(`/${game.slug}/`)).sort().map((path) => found[path] ?? '');
    return { title: game.title, frames: await Promise.all((urls.length > 0 ? urls : [game.art]).map(loadImage)) };
  }));
}

/** The village, slightly out of focus, so that the letter stands in front of it. */
function soften(picture: HTMLImageElement): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH * 1.12;
  canvas.height = HEIGHT * 1.12;
  const ctx = canvas.getContext('2d')!;
  ctx.filter = 'blur(2.5px) saturate(1.1)';
  ctx.drawImage(picture, -40, -40, canvas.width + 80, canvas.height + 80);
  return canvas;
}

async function create(canvas: HTMLCanvasElement): Promise<(t: number) => void> {
  const ctx = canvas.getContext('2d') as Ctx;
  const game = edition.games[4]!;
  await Promise.all(["700 90px 'Sansita Swashed'", "800 30px 'Alegreya Sans'"].map((font) => document.fonts.load(font)));
  const [wax, welcome, picture, depth, art, strips] = await Promise.all([loadImage(seal), loadImage(welcomePicture), loadImage(finalePicture), loadImage(closeness), loadImage(game.art), loadStrips()]);
  const card = await paintCard({ art, seal: wax, wish: game.wishes[0]!.text, names: { to: '', from: '' }, year: edition.year, accent: game.accent });
  const finale = createFinale(await createBackdrop(picture, depth, WIDTH, HEIGHT));
  const village = soften(welcome);

  return (t) => {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (t < START.games) {
      const zoom = 0.93 + 0.045 * t;
      const [w, h] = [village.width * zoom, village.height * zoom];
      ctx.drawImage(village, (WIDTH - w) / 2, (HEIGHT - h) / 2 + 20, w, h);
      drawSnow(ctx, t, 0.85);
      drawLetter(ctx, t, wax);
      drawWords(ctx, { text: 'Your New Year\nsurprise is waiting!', y: 366, size: 106, age: t - 0.42, left: START.seal + 0.3 - t });
    } else if (t < START.finale) {
      drawNight(ctx, t);
      drawSnow(ctx, t, 0.7);
      drawCards(ctx, t, strips);
      drawWish(ctx, t, card);
      const second = START.games + beat(5);
      drawWords(ctx, { text: 'A little game.', y: 432, size: 138, age: t - START.games - 0.12, left: second - t });
      drawWords(ctx, { text: 'A little magic.', y: 432, size: 138, age: t - second, left: START.wish - t });
      drawWords(ctx, { text: 'A special wish for you.', y: 396, size: 93, age: t - START.wish - 0.06, left: START.finale - 0.16 - t });
    } else {
      finale.draw(ctx, t);
      drawSnow(ctx, t, 0.8);
    }
    // Two flashes of warm light join the three parts.
    for (const at of [START.games, START.finale]) {
      const flash = t < at ? part(t, at - 0.14, at) : 1 - part(t, at, at + 0.4);
      if (flash <= 0 || flash > 1) continue;
      ctx.fillStyle = `rgba(255, 240, 206, ${flash ** 4})`;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      glow(ctx, WIDTH / 2, 820, 500 + 1300 * flash, '255, 206, 110', flash);
    }
  };
}

const canvas = document.querySelector('canvas')!;
const ready = create(canvas).then((draw) => {
  draw(0);
  return draw;
});

/** The scripts in this folder drive the clip through this object. */
const clip = {
  seconds: SECONDS,
  ready: () => ready.then(() => true),
  frame: async (t: number, quality = 0.97): Promise<string> => {
    (await ready)(t);
    return canvas.toDataURL('image/jpeg', quality).slice(23);
  },
  poster: async (t: number): Promise<string> => {
    (await ready)(t);
    return canvas.toDataURL('image/png').slice(22);
  },
  sound: async () => toWav(await mixSoundtrack()),
};
declare global {
  interface Window {
    clip: typeof clip;
  }
}
window.clip = clip;

// Open this page in a browser and press the picture to watch the clip.
canvas.addEventListener('click', () => {
  const start = performance.now();
  const step = (now: number): void => {
    const t = (now - start) / 1000;
    void ready.then((draw) => draw(Math.min(t, SECONDS - 0.01)));
    if (t < SECONDS) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
});
