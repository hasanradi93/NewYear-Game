import { collection, getDocs, limit, orderBy, query, Timestamp, where, type DocumentData, type Firestore } from 'firebase/firestore/lite';
import { readCache, writeCache } from './cache';
import type { Message, Play, Session, YearRecords } from './records';

const PAGE = 1000;

const millis = (value: unknown): number => (value instanceof Timestamp ? value.toMillis() : 0);
const word = (value: unknown): string => (typeof value === 'string' ? value : '');
const whole = (value: unknown): number => (typeof value === 'number' ? value : 0);

const toSession = (id: string, data: DocumentData): Session => ({
  id,
  visitor: word(data['visitor']),
  visit: whole(data['visit']),
  device: word(data['device']),
  browser: word(data['browser']),
  os: word(data['os']),
  lang: word(data['lang']),
  ref: word(data['ref']),
  country: word(data['country']),
  at: millis(data['at']),
});

const toPlay = (id: string, data: DocumentData): Play => ({
  id,
  session: word(data['session']),
  visitor: word(data['visitor']),
  game: word(data['game']),
  how: word(data['how']),
  state: word(data['state']),
  ms: whole(data['ms']),
  wish: word(data['wish']),
  reaction: word(data['reaction']),
  log: word(data['log']),
  at: millis(data['at']),
  endAt: millis(data['endAt']),
});

const toMessage = (id: string, data: DocumentData): Message => ({
  id,
  session: word(data['session']),
  visitor: word(data['visitor']),
  game: word(data['game']),
  name: word(data['name']),
  text: word(data['text']),
  status: word(data['status']) as Message['status'],
  at: millis(data['at']),
});

/** Read everything that changed since `after`, in pages. */
async function readSince<T extends { id: string }>(store: Firestore, path: string, field: string, after: number, convert: (id: string, data: DocumentData) => T): Promise<T[]> {
  const found: T[] = [];
  let from = after;
  for (;;) {
    const page = await getDocs(query(collection(store, path), where(field, '>', Timestamp.fromMillis(from)), orderBy(field), limit(PAGE)));
    for (const entry of page.docs) found.push(convert(entry.id, entry.data()));
    const last = page.docs[page.docs.length - 1];
    if (page.size < PAGE || !last) return found;
    // Step back one millisecond, so records that share the last moment are not skipped.
    from = Math.max(from + 1, millis(last.data()[field]) - 1);
  }
}

const latest = (values: readonly number[]): number => values.reduce((high, value) => Math.max(high, value), 0);

function merge<T extends { id: string }>(known: readonly T[], fresh: readonly T[]): T[] {
  const all = new Map(known.map((item) => [item.id, item]));
  for (const item of fresh) all.set(item.id, item);
  return [...all.values()];
}

/** All records of a year: the ones this browser knows, plus everything new. Messages are always read fresh. */
export async function loadYear(store: Firestore, year: number): Promise<YearRecords> {
  const key = `year-${year}`;
  const known = (await readCache<Pick<YearRecords, 'sessions' | 'plays'>>(key)) ?? { sessions: [], plays: [] };
  const base = `editions/${year}`;
  const [sessions, plays, messages] = await Promise.all([
    readSince(store, `${base}/sessions`, 'at', latest(known.sessions.map((entry) => entry.at)), toSession),
    readSince(store, `${base}/plays`, 'endAt', latest(known.plays.map((entry) => entry.endAt)), toPlay),
    readSince(store, `${base}/comments`, 'at', 0, toMessage),
  ]);
  const records = { sessions: merge(known.sessions, sessions), plays: merge(known.plays, plays), messages };
  if (sessions.length > 0 || plays.length > 0) await writeCache(key, { sessions: records.sessions, plays: records.plays });
  return records;
}
