import { isTest, type Message, type Play, type Session, type YearRecords } from '../data/records';

/** What the filter row at the top of the dashboard says. Empty text means "all". */
export interface Filter {
  from: number;
  to: number;
  game: string;
  country: string;
  device: string;
  source: string;
  includeTests: boolean;
}

export const everything: Filter = { from: 0, to: Number.MAX_SAFE_INTEGER, game: '', country: '', device: '', source: '', includeTests: false };

/** The part of a year that matches the filter. Every number and chart uses the same slice, so they always agree. */
export interface Slice {
  sessions: Session[];
  plays: Play[];
  messages: Message[];
}

export function applyFilter(records: YearRecords, filter: Filter): Slice {
  const wanted = (visitor: string, at: number): boolean => at >= filter.from && at < filter.to && (filter.includeTests || !isTest(visitor));
  const matches = (chosen: string, value: string): boolean => chosen === '' || chosen === value;

  let sessions = records.sessions.filter(
    (session) =>
      wanted(session.visitor, session.at) &&
      matches(filter.country, session.country) &&
      matches(filter.device, session.device) &&
      matches(filter.source, session.ref),
  );
  const known = new Set(sessions.map((session) => session.id));
  const plays = records.plays.filter((play) => known.has(play.session) && matches(filter.game, play.game));
  if (filter.game) {
    const playing = new Set(plays.map((play) => play.session));
    sessions = sessions.filter((session) => playing.has(session.id));
  }
  const visitFilters = filter.country !== '' || filter.device !== '' || filter.source !== '';
  const messages = records.messages.filter(
    (message) => wanted(message.visitor, message.at) && matches(filter.game, message.game) && (!visitFilters || known.has(message.session)),
  );
  return { sessions, plays, messages };
}
