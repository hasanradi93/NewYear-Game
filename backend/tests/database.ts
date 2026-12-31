import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, setDoc, Timestamp } from 'firebase/firestore';
import { encodeWrite, type Fields, type Write } from '@shared/analytics/firestore-rest';
import { randomId } from '@shared/analytics/identity';

export const PROJECT = 'demo-newyear-game';
export const ADMIN = 'owner@example.com';
const HOST = '127.0.0.1';
const PORT = 8085;

export const createDatabase = (): Promise<RulesTestEnvironment> =>
  initializeTestEnvironment({ projectId: PROJECT, firestore: { host: HOST, port: PORT, rules: readFileSync('backend/policies/firestore.rules', 'utf8') } });

/** Put the edition and the administrator in place, the way the provision script does. */
export async function seed(database: RulesTestEnvironment, open = true): Promise<void> {
  await database.clearFirestore();
  await database.withSecurityRulesDisabled(async (context) => {
    const store = context.firestore();
    await setDoc(doc(store, 'admins', ADMIN), { role: 'owner' });
    await setDoc(doc(store, 'editions', '2027'), { open, name: 'Test', games: ['winter-road-trip', 'magical-wish'] });
  });
}

/** A player's browser: the same request the website sends, without any sign-in. */
export async function send(writes: readonly Write[]): Promise<number> {
  const response = await fetch(`http://${HOST}:${PORT}/v1/projects/${PROJECT}/databases/(default)/documents:commit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ writes: writes.map((write) => encodeWrite(write, PROJECT)) }),
  });
  return response.status;
}

/** Read or list as a stranger who knows the project id. */
export async function peek(path: string): Promise<number> {
  const response = await fetch(`http://${HOST}:${PORT}/v1/projects/${PROJECT}/databases/(default)/documents/${path}`);
  return response.status;
}

export interface TestPlayer {
  session: string;
  visitor: string;
  sessionWrite(change?: Fields): Write;
  playWrite(change?: Fields, number?: number | string): Write;
  playUpdate(change: Fields, number?: number): Write;
  commentWrite(change?: Fields, number?: number): Write;
}

/** A message from someone who asked not to be counted. It takes one of ten places in the current five minutes. */
export function guestWrite(place: number, windowsAway = 0, change: Fields = {}): Write {
  const window = Math.floor(Date.now() / 300_000) + windowsAway;
  return {
    path: `editions/2027/comments/guest_${window}_${place}`,
    fields: { v: 1, session: 'guest', visitor: `guest${randomId(15)}`, game: 'winter-road-trip', name: '', text: 'Happy New Year!', status: 'new', ...change },
    stamps: ['at'],
    create: true,
  };
}

export function createPlayer(year = 2027): TestPlayer {
  const session = randomId();
  const visitor = randomId();
  const at = (kind: string, id: string): string => `editions/${year}/${kind}/${id}`;
  return {
    session,
    visitor,
    sessionWrite: (change = {}) => ({
      path: at('sessions', session),
      fields: { v: 1, visitor, visit: 1, device: 'phone', browser: 'Chrome', os: 'Android', lang: 'en', ref: 'whatsapp', country: 'LB', ...change },
      stamps: ['at'],
      create: true,
    }),
    playWrite: (change = {}, number = 0) => ({
      path: at('plays', `${session}_${number}`),
      fields: { v: 1, session, visitor, game: 'winter-road-trip', how: 'random', state: 'chosen', ms: 0, wish: '', reaction: '', log: 'chosen:0', ...change },
      stamps: ['at', 'endAt'],
      create: true,
    }),
    playUpdate: (change, number = 0) => ({
      path: at('plays', `${session}_${number}`),
      fields: { state: 'started', ms: 0, wish: '', reaction: '', log: 'chosen:0 started:900', ...change },
      stamps: ['endAt'],
      create: false,
    }),
    commentWrite: (change = {}, number = 0) => ({
      path: at('comments', `${session}_${number}`),
      fields: { v: 1, session, visitor, game: 'winter-road-trip', name: 'Sara', text: 'Happy New Year!', status: 'new', ...change },
      stamps: ['at'],
      create: true,
    }),
  };
}

export const hoursAgo = (hours: number): Timestamp => Timestamp.fromMillis(Date.now() - hours * 3_600_000);
export const pause = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));
