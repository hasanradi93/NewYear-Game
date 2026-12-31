import type { Play } from '../data/records';
import type { Slice } from './slice';
import { average, countActions, isShare } from './totals';

export interface GameReport {
  slug: string;
  /** Chosen for the player, by chance or after "another letter". */
  selected: number;
  direct: number;
  started: number;
  completed: number;
  skipped: number;
  unfinished: number;
  completionRate: number | null;
  averageMs: number | null;
  replays: number;
  wishes: number;
  topWishes: { id: string; count: number }[];
  reactions: number;
  messages: number;
  copies: number;
  saves: number;
  shares: number;
}

export function countBy<T>(items: readonly T[], key: (item: T) => string): { name: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const item of items) counts.set(key(item), (counts.get(key(item)) ?? 0) + 1);
  return [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

/** One report per game, most played first. Games nobody opened are listed too. */
export function perGame(slice: Slice, slugs: readonly string[]): GameReport[] {
  const known = new Set([...slugs, ...slice.plays.map((play) => play.game)]);
  return [...known]
    .map((slug) => report(slug, slice.plays.filter((play) => play.game === slug), slice.messages.filter((message) => message.game === slug).length))
    .sort((a, b) => b.started - a.started || a.slug.localeCompare(b.slug));
}

function report(slug: string, plays: Play[], messages: number): GameReport {
  const count = (test: (play: Play) => boolean): number => plays.filter(test).length;
  const started = count((play) => play.state !== 'chosen');
  const finished = plays.filter((play) => play.state === 'completed');
  return {
    slug,
    selected: count((play) => play.how === 'random' || play.how === 'another'),
    direct: count((play) => play.how === 'direct'),
    started,
    completed: finished.length,
    skipped: count((play) => play.state === 'skipped'),
    unfinished: count((play) => play.state === 'started'),
    completionRate: started === 0 ? null : finished.length / started,
    averageMs: average(finished.map((play) => play.ms)),
    replays: count((play) => play.how === 'replay'),
    wishes: count((play) => play.wish !== ''),
    topWishes: countBy(plays.filter((play) => play.wish !== ''), (play) => play.wish).slice(0, 5).map(({ name, count: times }) => ({ id: name, count: times })),
    reactions: count((play) => play.reaction !== ''),
    messages,
    copies: countActions(plays, (name) => name === 'copy-wish'),
    saves: countActions(plays, (name) => name === 'save-card'),
    shares: countActions(plays, isShare),
  };
}
