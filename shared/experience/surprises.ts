import { canDraw3d } from '../utilities/device';
import type { RandomSource } from '../utilities/random';
import { chooseGame } from './chooser';
import type { GameFacts } from './edition';
import type { Progress } from './progress';

export interface Surprises<T extends GameFacts> {
  /** The next game, never one that this device cannot play. */
  next(current?: string | null): T;
  /** Remember that a game did not start. Tells whether there is another one to offer. */
  giveUpOn(game: T): boolean;
}

/** Chooses the surprises of one visit and remembers what the device of the player can do. */
export function createSurprises<T extends GameFacts>(
  games: readonly T[],
  progress: Pick<Progress, 'last' | 'timesFinished'>,
  random: RandomSource,
  has3d: () => boolean = canDraw3d,
): Surprises<T> {
  const broken = new Set<string>();
  const playable = (): readonly T[] => {
    const left = games.filter((game) => !broken.has(game.slug));
    return left.length > 0 ? left : games;
  };
  return {
    next(current = null) {
      const game = chooseGame(playable(), progress, random, current);
      // The question costs an old phone some time, so it is only asked for a game that needs the answer.
      if (!game.needs3d || has3d()) return game;
      for (const { slug, needs3d } of games) if (needs3d) broken.add(slug);
      return chooseGame(playable(), progress, random, current);
    },
    giveUpOn(game) {
      broken.add(game.slug);
      return broken.size < games.length;
    },
  };
}
