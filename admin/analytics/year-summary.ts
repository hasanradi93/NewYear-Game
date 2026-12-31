import type { YearRecords } from '../data/records';
import { countBy } from './per-game';
import { applyFilter, everything } from './slice';
import { totals, type Totals } from './totals';

/** A whole year in a few numbers. It is small enough to keep forever, after the single records are deleted. */
export interface YearSummary {
  year: number;
  totals: Totals;
  /** Visits per day, counted from New Year's Day: -1 is 31 December. */
  daily: Record<string, number>;
  countries: { name: string; count: number }[];
  games: { name: string; count: number }[];
}

const DAY = 86_400_000;

export function dayOfSeason(time: number, year: number): number {
  const date = new Date(time);
  return Math.round((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - Date.UTC(year, 0, 1)) / DAY);
}

export function summarise(year: number, records: YearRecords): YearSummary {
  const slice = applyFilter(records, everything);
  const daily: Record<string, number> = {};
  for (const session of slice.sessions) {
    const key = String(dayOfSeason(session.at, year));
    daily[key] = (daily[key] ?? 0) + 1;
  }
  return {
    year,
    totals: totals(slice),
    daily,
    countries: countBy(slice.sessions, (session) => session.country).slice(0, 40),
    games: countBy(slice.plays.filter((play) => play.state !== 'chosen'), (play) => play.game),
  };
}

/** Read a stored summary. Anything unexpected is ignored instead of breaking the page. */
export function readSummary(text: string): YearSummary | null {
  try {
    const value = JSON.parse(text) as YearSummary;
    return typeof value.year === 'number' && typeof value.totals?.visits === 'number' && typeof value.daily === 'object' ? value : null;
  } catch {
    return null;
  }
}
