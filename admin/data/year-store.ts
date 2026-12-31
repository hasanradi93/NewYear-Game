import { collection, getDocs, limit, orderBy, query, startAfter, Timestamp, where, type DocumentData, type Firestore, type QueryDocumentSnapshot } from 'firebase/firestore/lite';
import { readCache, writeCache } from './cache';
import type { Message, Play, Session, YearRecords } from './records';

const PAGE = 1000;
/** The free plan allows 50,000 reads a day, so one look at the dashboard uses only a part. The next look continues. */
const MOST_PAGES = 10;
const MOST_MESSAGES = 500;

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

type Convert<T> = (id: string, data: DocumentData) => T;

/** Read what changed since `after`, page by page. Every page is handed over at once, so nothing is lost if the next one fails. */
async function readSince<T>(store: Firestore, path: string, field: string, after: number, convert: Convert<T>, keep: (page: T[]) => Promise<unknown>): Promise<void> {
  let last: QueryDocumentSnapshot | undefined;
  for (let number = 0; number < MOST_PAGES; number += 1) {
    const next = last ? [startAfter(last)] : [];
    const page = await getDocs(query(collection(store, path), where(field, '>', Timestamp.fromMillis(after)), orderBy(field), ...next, limit(PAGE)));
    if (page.size > 0) await keep(page.docs.map((entry) => convert(entry.id, entry.data())));
    last = page.docs[page.docs.length - 1];
    if (page.size < PAGE) return;
  }
}

/** The newest messages, or only those that are newer than the ones already on the screen. */
async function readMessages(store: Firestore, path: string, known: readonly Message[]): Promise<Message[]> {
  const newer = where('at', '>', Timestamp.fromMillis(latest(known.map((entry) => entry.at))));
  const found = await getDocs(query(collection(store, path), newer, orderBy('at', 'desc'), limit(MOST_MESSAGES)));
  return merge(known, found.docs.map((entry) => toMessage(entry.id, entry.data())));
}

const latest = (values: readonly number[]): number => values.reduce((high, value) => Math.max(high, value), 0);

function merge<T extends { id: string }>(known: readonly T[], fresh: readonly T[]): T[] {
  const all = new Map(known.map((item) => [item.id, item]));
  for (const item of fresh) all.set(item.id, item);
  return [...all.values()];
}

/**
 * All records of a year: the ones this browser knows, plus everything new.
 * Pass the messages that are already on the screen to read only newer ones.
 */
export async function loadYear(store: Firestore, year: number, knownMessages: readonly Message[] = []): Promise<YearRecords> {
  const key = `year-${year}`;
  const base = `editions/${year}`;
  const records = (await readCache<Pick<YearRecords, 'sessions' | 'plays'>>(key)) ?? { sessions: [], plays: [] };
  const [messages] = await Promise.all([
    readMessages(store, `${base}/comments`, knownMessages),
    readSince(store, `${base}/sessions`, 'at', latest(records.sessions.map((entry) => entry.at)), toSession, (page) => {
      records.sessions = merge(records.sessions, page);
      return writeCache(key, records);
    }),
    readSince(store, `${base}/plays`, 'endAt', latest(records.plays.map((entry) => entry.endAt)), toPlay, (page) => {
      records.plays = merge(records.plays, page);
      return writeCache(key, records);
    }),
  ]);
  return { ...records, messages };
}
