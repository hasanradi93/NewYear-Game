import seal from '@shared/assets/seal.webp';
import { easeInOut } from '@shared/animations/easing';
import { loadImage } from '@shared/game-engine/images';
import { paintCard } from '@shared/sharing/card-painter';
import { edition } from '../../../../configuration/edition';
import { drawFlash } from '../../painting/flash';
import { drawOutOfFocus } from '../../painting/focus';
import { part } from '../../painting/paint';
import { drawSnow } from '../../painting/snow';
import { drawWords } from '../../painting/words';
import { drawWish } from '../../scenes/wish';
import { HEIGHT, WIDTH } from '../../timeline';
import type { Draw, Story } from '../story';
import { createEnding } from './ending';
import { drawLetters } from './letters';
import { openNight } from './night';
import { START } from './plan';
import { nightSong } from './song';
import { cues } from './sounds';

/** Everybody can write these names: a letter from a daughter to her mother. */
const NAMES = { to: 'Mama', from: 'Lina' } as const;
const WISH = 'star-3';
/** The games on the stamps of the three letters. */
const STAMPS = ['hidden-under-snow', 'secret-winter-box', 'magical-wish'] as const;

async function prepare(): Promise<Draw> {
  const art = (slug: string): string => edition.games.find((game) => game.slug === slug)!.art;
  const stars = edition.games.find((game) => game.slug === 'magical-wish')!;
  const heart = openNight('heart');
  const ending = createEnding(openNight('year'));
  const [wax, picture, ...stamps] = await Promise.all([loadImage(seal), loadImage(stars.art), ...STAMPS.map((slug) => loadImage(art(slug)))]);
  const wish = stars.wishes.find(({ id }) => id === WISH) ?? stars.wishes[0]!;
  const card = await paintCard({ art: picture, seal: wax, wish: wish.text, names: NAMES, year: edition.year, accent: stars.accent });

  return async (ctx, t) => {
    if (t < START.finale) {
      const soft = easeInOut(part(t, START.letters - 0.1, START.letters + 0.5));
      await heart.draw(ctx, t);
      drawOutOfFocus(ctx, soft);
      ctx.fillStyle = `rgba(9, 14, 48, ${soft * 0.34})`;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      drawSnow(ctx, t, 0.3 + soft * 0.4);
      if (t < START.card) drawLetters(ctx, t, stamps, wax);
      drawWish(ctx, card, t - START.card, START.finale - START.card, { height: 900, y: 772 });
      drawWords(ctx, { text: 'Almost midnight…', y: 396, size: 118, age: t - 0.14, left: START.question - t, pace: 0.16 });
      drawWords(ctx, { text: 'Who are you\nthinking of?', y: 328, size: 100, age: t - START.question - 0.06, left: START.letters + 0.1 - t, pace: 0.12 });
      drawWords(ctx, { text: 'Send a wish\nwith their name.', y: 330, size: 102, age: t - START.letters - 0.16, left: START.seal - 0.1 - t, pace: 0.1 });
    } else {
      await ending.draw(ctx, t - START.finale);
      drawSnow(ctx, t, 0.5);
    }
    drawFlash(ctx, t - START.card);
    drawFlash(ctx, t - START.finale);
  };
}

/** Story 3: a quiet night, a heart of stars, and a letter with the name of someone you love. */
export const story: Story = { poster: 14.2, song: nightSong, cues, prepare };
