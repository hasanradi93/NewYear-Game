# The smallest game that works

This is the game of the [trial of 2028](../../.planning/history/trial-of-2028.md): five taps on five stars. It was checked by the type check, built,
and played to the wish by its automatic player. Copy it as a start, or read it to see how the pieces fit together. The rules for a **good** game are in
[BUILD-A-GAME.md](BUILD-A-GAME.md): this example has no story, no pictures, no celebration and no help for people who wait.

What else a new year needs is in [ADD-A-NEW-YEAR.md](ADD-A-NEW-YEAR.md). The gesture `tap` did not exist in 2027. How it was added:
[COMMON-OR-YEAR.md](COMMON-OR-YEAR.md#a-new-gesture).

## The game: `years/2028/games/snow-globe/index.ts`

It connects the parts: screen, touch, keyboard, loop, progress lights, and the end. It knows nothing about letter, card or database.

```ts
import { createCanvasStage } from '@shared/game-engine/canvas-stage';
import type { CreateGame } from '@shared/game-engine/contract';
import { trackKeyboard } from '@shared/game-engine/keyboard';
import { createLoop } from '@shared/game-engine/loop';
import { trackPointer } from '@shared/game-engine/pointer';
import { createStars } from './story/stars';

/** Wake the Snow Globe: five taps on five glowing stars. */
const createGame: CreateGame = async ({ host, hud, audio, random, quality, complete }) => {
  const stage = createCanvasStage(host, quality);
  const stars = createStars(random);
  let started = false;
  const touch = (x: number, y: number): void => {
    if (!started || stars.done || !stars.wake(x, y, stage.view)) return;
    audio.play('sparkle');
    hud.setProgress(stars.count, stars.total);
    if (stars.done) complete();
  };
  const stopPointer = trackPointer(host, { tap: ({ x, y }) => touch(x, y) });
  const keyboard = trackKeyboard((key) => {
    const { x, y } = stars.target(stage.view);
    if (key === 'action') touch(x, y);
  });
  const loop = createLoop((_dt, elapsed) => {
    stage.begin();
    stars.draw(stage.ctx, stage.view, elapsed);
  });
  loop.start();
  return {
    start() {
      started = true;
      hud.setProgress(0, stars.total);
      hud.hint('Tap the glowing star', 5, 'tap');
    },
    pause: () => loop.stop(),
    resume: () => loop.start(),
    destroy() {
      loop.stop();
      stopPointer();
      keyboard.destroy();
      stage.destroy();
    },
    inspect: () => ({ phase: stars.done ? 'done' : 'play', count: stars.count, target: stars.done ? null : stars.target(stage.view) }),
  };
};

export default createGame;
```

## Its world: `years/2028/games/snow-globe/story/stars.ts`

All chance comes from `random`, so `?seed=5` gives the same game again.

```ts
import type { Viewport } from '@shared/game-engine/viewport';
import { TAU } from '@shared/utilities/math';
import type { RandomSource } from '@shared/utilities/random';

const TOTAL = 5;

/** Five stars that wake one after the other. */
export function createStars(random: RandomSource) {
  const places = Array.from({ length: TOTAL }, () => ({ x: random.range(0.2, 0.8), y: random.range(0.25, 0.7) }));
  let count = 0;
  const target = (view: Viewport): { x: number; y: number } => {
    const place = places[Math.min(count, TOTAL - 1)]!;
    return { x: place.x * view.width, y: place.y * view.height };
  };
  return {
    total: TOTAL,
    get count() {
      return count;
    },
    get done() {
      return count === TOTAL;
    },
    target,
    wake(x: number, y: number, view: Viewport): boolean {
      const goal = target(view);
      if (Math.hypot(goal.x - x, goal.y - y) > 60) return false;
      count += 1;
      return true;
    },
    draw(ctx: CanvasRenderingContext2D, view: Viewport, time: number): void {
      ctx.fillStyle = '#123a3f';
      ctx.fillRect(0, 0, view.width, view.height);
      places.forEach((place, index) => {
        ctx.fillStyle = index < count ? '#ffe0a1' : index === count ? '#f5b84a' : '#2f6d70';
        ctx.beginPath();
        ctx.arc(place.x * view.width, place.y * view.height, index === count ? 26 + Math.sin(time * 4) * 4 : 14, 0, TAU);
        ctx.fill();
      });
    },
  };
}
```

## Its words: one entry in `years/2028/configuration/manifest.ts`

```ts
{
  slug: 'snow-globe',
  title: 'Wake the Snow Globe',
  teaser: 'Somebody forgot to switch on the winter. Touch the five sleeping stars.',
  howTo: 'Tap the glowing star. Five stars wake the winter.',
  gesture: 'tap',
},
```

## Its connections: `years/2028/configuration/edition.ts`, complete

The second game is a favourite of 2027. It is not copied, only connected from its old folder.

```ts
import type { Edition, EditionGame } from '@shared/experience/edition';
import landscape from '../assets/welcome-landscape.webp';
import portrait from '../assets/welcome-portrait.webp';
import starArt from '../../2027/games/magical-wish/assets/art.webp';
import globeArt from '../games/snow-globe/assets/art.webp';
import { firstLetter } from '../../2027/music/scores/first-letter';
import { waitingSky } from '../../2027/music/scores/waiting-sky';
import { glassWinter } from '../music/scores/glass-winter';
import { magicalWishWishes } from '../wishes/magical-wish';
import { snowGlobeWishes } from '../wishes/snow-globe';
import { manifest, type GameSlug } from './manifest';

/** Connects the words in manifest.ts with pictures, music, wishes and game code. */
const parts: Record<GameSlug, Pick<EditionGame, 'art' | 'accent' | 'song' | 'wishes' | 'load'>> = {
  'snow-globe': {
    art: globeArt,
    accent: '#1f6b55',
    song: glassWinter,
    wishes: snowGlobeWishes,
    load: () => import('../games/snow-globe'),
  },
  'magical-wish': {
    art: starArt,
    accent: '#2c4391',
    song: waitingSky,
    wishes: magicalWishWishes,
    load: () => import('../../2027/games/magical-wish'),
  },
};

export const edition: Edition = {
  ...manifest,
  welcome: { portrait, landscape, song: firstLetter },
  games: manifest.games.map((facts) => ({ ...facts, ...parts[facts.slug] })),
};
```

## Its automatic player: `years/2028/tests/players/snow-globe.mjs`

It asks the game with `inspect()` where the next star is, and then touches the screen like a person.

```js
import { takeHand } from '../../../../testing/tools/finger.mjs';

/** Plays the game to the end with real input. Resolves when the wish appears. */
export async function play(page) {
  const hand = await takeHand(page);
  for (;;) {
    const state = await page.evaluate(() => window.__game?.inspect() ?? null);
    if (!state?.target) break;
    await hand.down(state.target);
    await hand.up();
    await page.waitForTimeout(1800);
  }
  await page.waitForSelector('.wish', { timeout: 25_000 });
}
```

## Its song: `years/2028/music/scores/glass-winter.ts`

`npm run songs` plays the notes once and saves them as a small sound file.

```ts
import type { Song } from '@shared/audio/score';
import recording from '../recordings/glass-winter.mp3';

export const glassWinter: Song = {
  recording,
  title: 'Glass Winter',
  credit: 'Original, written for 2028',
  bpm: 60,
  beats: 32,
  tracks: [{ instrument: 'pad', gain: 1, room: 0.8, notes: 'F2+C3+F3:8 F2+C3+G3:8 F2+D3+F3:8 F2+C3+G3:8' }],
};
```
