import { readLog, type Message, type Play, type Session } from '../data/records';
import type { Slice } from './slice';
import { isShare } from './totals';

/** Everything known about one anonymous visitor. */
export interface VisitorReport {
  visitor: string;
  sessions: Session[];
  plays: Play[];
  messages: Message[];
  first: number;
  last: number;
  visits: number;
  started: number;
  completed: number;
  differentGames: number;
  sameGameAgain: number;
  wishes: number;
  copied: number;
  saved: number;
  shared: string[];
  reactions: string[];
}

/** One entry per visitor, latest first. */
export function visitorReports(slice: Slice): VisitorReport[] {
  const groups = new Map<string, { sessions: Session[]; plays: Play[]; messages: Message[] }>();
  const group = (visitor: string): { sessions: Session[]; plays: Play[]; messages: Message[] } => {
    const known = groups.get(visitor);
    if (known) return known;
    const created = { sessions: [], plays: [], messages: [] };
    groups.set(visitor, created);
    return created;
  };
  for (const session of slice.sessions) group(session.visitor).sessions.push(session);
  for (const play of slice.plays) groups.get(play.visitor)?.plays.push(play);
  for (const message of slice.messages) groups.get(message.visitor)?.messages.push(message);
  return [...groups].map(([visitor, records]) => describe(visitor, records)).sort((a, b) => b.last - a.last);
}

function describe(visitor: string, { sessions, plays, messages }: { sessions: Session[]; plays: Play[]; messages: Message[] }): VisitorReport {
  sessions.sort((a, b) => b.at - a.at);
  plays.sort((a, b) => a.at - b.at);
  const started = plays.filter((play) => play.state !== 'chosen');
  const games = new Set(started.map((play) => play.game));
  const actions = plays.flatMap((play) => readLog(play.log).map((action) => action.name));
  return {
    visitor,
    sessions,
    plays,
    messages,
    first: sessions[sessions.length - 1]?.at ?? 0,
    last: Math.max(sessions[0]?.at ?? 0, ...plays.slice(-5).map((play) => play.endAt)),
    visits: Math.max(sessions.length, sessions[0]?.visit ?? 0),
    started: started.length,
    completed: started.filter((play) => play.state === 'completed').length,
    differentGames: games.size,
    sameGameAgain: started.length - games.size,
    wishes: plays.filter((play) => play.wish !== '').length,
    copied: actions.filter((name) => name === 'copy-wish').length,
    saved: actions.filter((name) => name === 'save-card').length,
    shared: [...new Set(actions.filter(isShare))],
    reactions: [...new Set(plays.flatMap((play) => play.reaction || []))],
  };
}
