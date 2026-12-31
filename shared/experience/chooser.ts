import type { RandomSource } from '../utilities/random';
import type { GameFacts, Wish } from './edition';
import type { Progress } from './progress';

/**
 * Pick a surprise. New games come first; after that every game stays possible,
 * except the one that was just played.
 */
export function chooseGame<T extends GameFacts>(
  games: readonly T[],
  progress: Pick<Progress, 'last' | 'timesFinished'>,
  random: RandomSource,
  current: string | null = null,
): T {
  const avoid = current ?? progress.last;
  const others = games.filter((game) => game.slug !== avoid);
  const pool = others.length > 0 ? others : games;
  const fresh = pool.filter((game) => progress.timesFinished(game.slug) === 0);
  return random.pick(fresh.length > 0 ? fresh : pool);
}

/** Pick a wish the player has not seen yet; when all are seen, any wish except the latest one. */
export function chooseWish(wishes: readonly Wish[], seen: readonly string[], random: RandomSource): Wish {
  const fresh = wishes.filter((wish) => !seen.includes(wish.id));
  if (fresh.length > 0) return random.pick(fresh);
  const latest = seen[seen.length - 1];
  const others = wishes.filter((wish) => wish.id !== latest);
  return random.pick(others.length > 0 ? others : wishes);
}
