import { readLog, type Play } from '../data/records';
import type { Slice } from './slice';

export interface Totals {
  visits: number;
  visitors: number;
  returning: number;
  opened: number;
  started: number;
  completed: number;
  /** The player asked for the wish before the end. */
  skipped: number;
  /** Started, but neither finished nor skipped. */
  unfinished: number;
  /** Completed out of started, from 0 to 1. Null when nothing was started. */
  completionRate: number | null;
  wishes: number;
  averagePlayMs: number | null;
  averageVisitMs: number | null;
  reactions: number;
  messages: number;
  copies: number;
  saves: number;
  shares: number;
  replays: number;
}

/** Share buttons that were pressed. Whether a message was really sent cannot be known. */
export const isShare = (name: string): boolean => name.startsWith('share-') || name === 'copy-year-link' || name === 'copy-game-link';

export const countActions = (plays: readonly Play[], test: (name: string) => boolean): number =>
  plays.reduce((sum, play) => sum + readLog(play.log).filter((action) => test(action.name)).length, 0);

export const average = (values: readonly number[]): number | null =>
  values.length === 0 ? null : values.reduce((sum, value) => sum + value, 0) / values.length;

export function totals(slice: Slice): Totals {
  const { sessions, plays, messages } = slice;
  const inState = (...states: string[]): number => plays.filter((play) => states.includes(play.state)).length;
  const started = plays.length - inState('chosen');
  const completed = inState('completed');
  const lastSeen = new Map<string, number>();
  for (const play of plays) lastSeen.set(play.session, Math.max(lastSeen.get(play.session) ?? 0, play.endAt));

  return {
    visits: sessions.length,
    visitors: new Set(sessions.map((session) => session.visitor)).size,
    returning: new Set(sessions.filter((session) => session.visit > 1).map((session) => session.visitor)).size,
    opened: plays.length,
    started,
    completed,
    skipped: inState('skipped'),
    unfinished: inState('started'),
    completionRate: started === 0 ? null : completed / started,
    wishes: plays.filter((play) => play.wish !== '').length,
    averagePlayMs: average(plays.filter((play) => play.state === 'completed').map((play) => play.ms)),
    averageVisitMs: average(sessions.flatMap((session) => Math.max(0, (lastSeen.get(session.id) ?? 0) - session.at) || [])),
    reactions: plays.filter((play) => play.reaction !== '').length,
    messages: messages.length,
    copies: countActions(plays, (name) => name === 'copy-wish'),
    saves: countActions(plays, (name) => name === 'save-card'),
    shares: countActions(plays, isShare),
    replays: plays.filter((play) => play.how === 'replay').length,
  };
}

export interface FunnelStep {
  label: string;
  count: number;
}

/** How far visits go, from opening the letter to sending it on. */
export function funnel(slice: Slice): FunnelStep[] {
  const visitsWith = (test: (play: Play) => boolean): number => new Set(slice.plays.filter(test).map((play) => play.session)).size;
  return [
    { label: 'Opened the letter', count: slice.sessions.length },
    { label: 'Started a game', count: visitsWith((play) => play.state !== 'chosen') },
    { label: 'Received a wish', count: visitsWith((play) => play.wish !== '') },
    { label: 'Shared, copied or saved', count: visitsWith((play) => readLog(play.log).some(({ name }) => isShare(name) || name === 'copy-wish' || name === 'save-card')) },
  ];
}
