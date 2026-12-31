import seal from '@shared/assets/seal.webp';
import { loadImage } from '@shared/game-engine/images';
import { paintCard } from '@shared/sharing/card-painter';
import { edition } from '../../../../configuration/edition';
import closeness from '../../assets/finale-depth.webp';
import finalePicture from '../../assets/finale.webp';
import welcomePicture from '../../assets/welcome.webp';
import { createBackdrop } from '../../painting/backdrop';
import { drawFlash } from '../../painting/flash';
import { drawNight } from '../../painting/night';
import { drawSnow } from '../../painting/snow';
import { drawWords } from '../../painting/words';
import { createFinale } from '../../scenes/finale';
import { drawWish } from '../../scenes/wish';
import { HEIGHT, WIDTH } from '../../timeline';
import type { Draw, Story } from '../story';
import { drawCards, type GameStrip } from './cards';
import { drawLetter } from './letter';
import { beat, START } from './plan';
import { clipSong } from './song';
import { cues } from './sounds';

/** Pictures of the real games, made by record-games.mjs. A game without a recording shows its painting. */
async function loadStrips(): Promise<GameStrip[]> {
  const found = import.meta.glob<string>('../../frames/letter/*/*.jpg', { import: 'default', query: '?url', eager: true });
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

async function prepare(): Promise<Draw> {
  const game = edition.games[4]!;
  const [wax, welcome, picture, depth, art, strips] = await Promise.all([loadImage(seal), loadImage(welcomePicture), loadImage(finalePicture), loadImage(closeness), loadImage(game.art), loadStrips()]);
  const card = await paintCard({ art, seal: wax, wish: game.wishes[0]!.text, names: { to: '', from: '' }, year: edition.year, accent: game.accent });
  const finale = createFinale(await createBackdrop(picture, depth, WIDTH, HEIGHT), { title: 'Happy New Year', claim: 'Play. Discover. Smile.', seconds: START.end - START.finale, beat });
  const village = soften(welcome);

  return (ctx, t) => {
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
      drawWish(ctx, card, t - START.wish, START.finale - START.wish);
      const second = START.games + beat(5);
      drawWords(ctx, { text: 'A little game.', y: 432, size: 138, age: t - START.games - 0.12, left: second - t });
      drawWords(ctx, { text: 'A little magic.', y: 432, size: 138, age: t - second, left: START.wish - t });
      drawWords(ctx, { text: 'A special wish for you.', y: 396, size: 93, age: t - START.wish - 0.06, left: START.finale - 0.16 - t });
    } else {
      finale.draw(ctx, t - START.finale);
      drawSnow(ctx, t, 0.8);
    }
    drawFlash(ctx, t - START.games);
    drawFlash(ctx, t - START.finale);
  };
}

/** Story 1: a letter falls out of the sky. Inside are five little games and a wish. */
export const story: Story = { poster: 13.75, song: clipSong, cues, prepare };
