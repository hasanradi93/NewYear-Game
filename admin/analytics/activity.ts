import type { Slice } from './slice';

export interface ActivityPoint {
  /** Start of the hour or day. */
  at: number;
  visits: number;
  started: number;
  completed: number;
}

export type Step = 'hour' | 'day';

const HOUR = 3_600_000;
const MOST_HOURS = 72;

export function floorTo(step: Step, time: number): number {
  const date = new Date(time);
  if (step === 'hour') date.setMinutes(0, 0, 0);
  else date.setHours(0, 0, 0, 0);
  return date.getTime();
}

function next(step: Step, time: number): number {
  if (step === 'hour') return time + HOUR;
  const date = new Date(time);
  date.setDate(date.getDate() + 1);
  return date.getTime();
}

/** Short periods are shown by hour, longer ones by day. */
export const chooseStep = (from: number, to: number): Step => ((to - from) / HOUR <= MOST_HOURS ? 'hour' : 'day');

/** One point per hour or day between the first and the last visit, including the quiet ones. */
export function activity(slice: Slice, from: number, to: number): { step: Step; points: ActivityPoint[] } {
  const times = slice.sessions.map((session) => session.at);
  if (times.length === 0) return { step: 'day', points: [] };
  const first = Math.max(from, Math.min(...minMax(times)));
  const last = Math.min(to - 1, Math.max(...minMax(times)));
  const step = chooseStep(first, last);
  const points = new Map<number, ActivityPoint>();
  for (let at = floorTo(step, first); at <= last; at = next(step, at)) points.set(at, { at, visits: 0, started: 0, completed: 0 });
  const add = (time: number, field: 'visits' | 'started' | 'completed'): void => {
    const point = points.get(floorTo(step, time));
    if (point) point[field] += 1;
  };
  for (const session of slice.sessions) add(session.at, 'visits');
  for (const play of slice.plays) {
    if (play.state !== 'chosen') add(play.at, 'started');
    if (play.state === 'completed') add(play.at, 'completed');
  }
  return { step, points: [...points.values()] };
}

/** Spreading a very long list into Math.min overflows the stack, so reduce it first. */
function minMax(values: readonly number[]): [number, number] {
  let low = Infinity;
  let high = -Infinity;
  for (const value of values) {
    if (value < low) low = value;
    if (value > high) high = value;
  }
  return [low, high];
}
