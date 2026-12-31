/** What the database holds about visits. Times are milliseconds since 1970. */
export interface Session {
  id: string;
  visitor: string;
  /** 1 on a visitor's first visit, 2 on the second ... */
  visit: number;
  device: string;
  browser: string;
  os: string;
  lang: string;
  ref: string;
  country: string;
  at: number;
}

export interface Play {
  id: string;
  session: string;
  visitor: string;
  game: string;
  how: string;
  state: string;
  ms: number;
  wish: string;
  reaction: string;
  log: string;
  at: number;
  endAt: number;
}

export type MessageStatus = 'new' | 'read' | 'favourite' | 'hidden';

export interface Message {
  id: string;
  session: string;
  visitor: string;
  game: string;
  name: string;
  text: string;
  status: MessageStatus;
  at: number;
}

export interface YearRecords {
  sessions: Session[];
  plays: Play[];
  messages: Message[];
}

/** Automated tests use visitor ids that start with "qa". */
export const isTest = (visitor: string): boolean => visitor.startsWith('qa');

export interface LoggedAction {
  name: string;
  /** Milliseconds after the game was chosen. */
  after: number;
}

/** Read "chosen:0 started:3012 copy-wish:71000". */
export function readLog(log: string): LoggedAction[] {
  return log.split(' ').flatMap((entry) => {
    const cut = entry.lastIndexOf(':');
    const after = Number(entry.slice(cut + 1));
    return cut > 0 && Number.isFinite(after) ? [{ name: entry.slice(0, cut), after }] : [];
  });
}
