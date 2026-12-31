import { readStored, writeStored } from '../utilities/storage';

interface Saved {
  last: string | null;
  finished: Record<string, number>;
  wishes: Record<string, string[]>;
}

const EMPTY: Saved = { last: null, finished: {}, wishes: {} };

/** What this player has already discovered, remembered on their own device. */
export interface Progress {
  readonly last: string | null;
  timesFinished(slug: string): number;
  seenWishes(slug: string): readonly string[];
  /** Games finished at least once. */
  discovered(slugs: readonly string[]): string[];
  recordFinish(slug: string, wishId: string): void;
}

export function createProgress(year: number): Progress {
  const key = `progress:${year}`;
  const saved: Saved = { ...EMPTY, ...readStored<Partial<Saved>>(key, {}) };

  return {
    get last() {
      return saved.last;
    },
    timesFinished: (slug) => saved.finished[slug] ?? 0,
    seenWishes: (slug) => saved.wishes[slug] ?? [],
    discovered: (slugs) => slugs.filter((slug) => (saved.finished[slug] ?? 0) > 0),
    recordFinish(slug, wishId) {
      saved.last = slug;
      saved.finished = { ...saved.finished, [slug]: (saved.finished[slug] ?? 0) + 1 };
      const seen = (saved.wishes[slug] ?? []).filter((id) => id !== wishId);
      saved.wishes = { ...saved.wishes, [slug]: [...seen, wishId] };
      writeStored(key, saved);
    },
  };
}
