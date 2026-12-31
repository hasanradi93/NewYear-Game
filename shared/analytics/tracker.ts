import { backendReady } from '../configuration/backend';
import { cleanMessage, cleanName } from '../security/sanitize';
import { wait } from '../utilities/timing';
import { estimateCountry } from './country';
import { describeEnvironment } from './environment';
import { commit, type Fields, type Write } from './firestore-rest';
import { countingAllowed, randomId, recogniseVisitor } from './identity';

export type PlaySource = 'random' | 'direct' | 'another' | 'replay';
export type PlayState = 'chosen' | 'started' | 'completed' | 'skipped';
export type Reaction = 'love' | 'smile' | 'laugh' | 'touched' | 'party';

/** `enough`: this visit has sent as many messages as one visit may. */
export type Delivery = 'sent' | 'failed' | 'enough';

interface Play {
  id: string;
  created: boolean;
  dirty: boolean;
  since: number;
  startedAt: number;
  fields: { game: string; how: PlaySource; state: PlayState; ms: number; wish: string; reaction: string; log: string };
}

export interface Tracker {
  /** False when no database is connected, so the screens can hide what needs it. */
  readonly connected: boolean;
  /** False when the player asked not to be counted. Messages still work, because writing one is a choice. */
  readonly counting: boolean;
  choose(game: string, how: PlaySource): void;
  start(): void;
  finish(state: 'completed' | 'skipped', wish: string): void;
  /** Record something the player did, such as "copy-wish" or "share-whatsapp". */
  act(name: string): void;
  react(reaction: Reaction): Promise<boolean>;
  comment(message: string, name: string): Promise<Delivery>;
}

const MAX_PLAYS = 30;
const MAX_COMMENTS = 5;
const MAX_LOG = 900;
/** The database accepts fewer than 20 records in one request. */
const MAX_TOGETHER = 12;
/** Guests share ten places for every five minutes (see firestore.rules). A taken place is refused, so try a few. */
const GUEST_WINDOW = 300_000;
const GUEST_TRIES = 4;
const FIRST_SEND = 3500;
const LATER_SEND = 2500;
/** The database refuses two changes of one play within 0.4 seconds. */
const BREATH = 450;

export function createTracker(year: number): Tracker {
  const active = backendReady && countingAllowed();
  const session = randomId();
  const visitor = active ? recogniseVisitor() : { id: `guest${randomId(15)}`, visit: 1 };
  const path = (kind: string, id: string): string => `editions/${year}/${kind}/${id}`;
  const plays: Play[] = [];
  let sessionFields: Fields | null = null;
  let sessionSent = false;
  let comments = 0;
  let timer = 0;
  let failures = 0;
  let lastAnswer = -BREATH;
  let queue: Promise<unknown> = Promise.resolve();
  let letters: Promise<unknown> = Promise.resolve();

  const current = (): Play | undefined => plays[plays.length - 1];

  /** Someone who is not counted has no session. The message then takes one of the free places for guests. */
  const deliver = async (fields: Fields): Promise<boolean> => {
    const write = (id: string, owner: string): Write => ({ path: path('comments', id), fields: { ...fields, session: owner }, stamps: ['at'], create: true });
    if (active) return (await commit([write(`${session}_${comments}`, session)])) === 200;
    const first = Math.floor(Math.random() * 10);
    for (let next = 0; next < GUEST_TRIES; next += 1) {
      const status = await commit([write(`guest_${Math.floor(Date.now() / GUEST_WINDOW)}_${(first + next * 3) % 10}`, 'guest')]);
      if (status === 200 || status === 0) return status === 200;
    }
    return false;
  };

  const sessionWrite = (): Write[] =>
    sessionSent || !sessionFields ? [] : [{ path: path('sessions', session), fields: sessionFields, stamps: ['at'], create: true }];

  const playWrite = (play: Play): Write => {
    const { game, how, ...changing } = play.fields;
    return play.created
      ? { path: path('plays', play.id), fields: changing, stamps: ['endAt'], create: false }
      : { path: path('plays', play.id), fields: { v: 1, session, visitor: visitor.id, game, how, ...changing }, stamps: ['at', 'endAt'], create: true };
  };

  const send = async (leaving: boolean): Promise<void> => {
    if (!leaving) await wait(Math.max(0, lastAnswer + BREATH - performance.now()));
    const changed = plays.filter((play) => play.dirty).slice(0, MAX_TOGETHER);
    const writes = [...sessionWrite(), ...changed.map(playWrite)];
    if (writes.length === 0 || failures > 3) return;
    for (const play of changed) play.dirty = false;
    const status = await commit(writes, leaving);
    lastAnswer = performance.now();
    if (status === 200) {
      sessionSent = true;
      for (const play of changed) play.created = true;
      failures = 0;
      return;
    }
    failures += status === 0 ? 1 : 2;
    for (const play of changed) play.dirty = true;
    if (!leaving) plan(LATER_SEND * 2);
  };

  const flush = (leaving = false): void => {
    window.clearTimeout(timer);
    if (active) queue = queue.then(() => send(leaving));
  };
  const plan = (delay: number): void => {
    window.clearTimeout(timer);
    if (active) timer = window.setTimeout(() => flush(), delay);
  };

  const note = (name: string): void => {
    const play = current();
    if (!play || play.fields.log.length > MAX_LOG) return;
    const entry = `${name}:${Math.round(performance.now() - play.since)}`;
    play.fields.log = play.fields.log ? `${play.fields.log} ${entry}` : entry;
    play.dirty = true;
  };

  const post = async (message: string, name: string): Promise<Delivery> => {
    const text = cleanMessage(message);
    const game = current()?.fields.game ?? '';
    if (comments >= MAX_COMMENTS) return 'enough';
    if (!text || !backendReady) return 'failed';
    if (active) flush();
    await queue;
    if (!(await deliver({ v: 1, visitor: visitor.id, game, name: cleanName(name), text, status: 'new' }))) return 'failed';
    comments += 1;
    note('comment');
    plan(LATER_SEND);
    return 'sent';
  };

  if (active) {
    const base = { v: 1, visitor: visitor.id, visit: visitor.visit, ...describeEnvironment(), country: 'ZZ' };
    sessionFields = base;
    estimateCountry().then((country) => { sessionFields = { ...base, country }; }).catch(() => undefined);
    document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && flush(true));
    window.addEventListener('pagehide', () => flush(true));
  }

  return {
    connected: backendReady,
    counting: active,
    choose(game, how) {
      if (plays.length >= MAX_PLAYS) return;
      const fields = { game, how, state: 'chosen' as const, ms: 0, wish: '', reaction: '', log: '' };
      plays.push({ id: `${session}_${plays.length}`, created: false, dirty: true, since: performance.now(), startedAt: 0, fields });
      note('chosen');
      plan(FIRST_SEND);
    },
    start() {
      const play = current();
      if (!play) return;
      play.startedAt = performance.now();
      play.fields.state = 'started';
      note('started');
      flush();
    },
    finish(state, wish) {
      const play = current();
      if (!play) return;
      play.fields.state = state;
      play.fields.ms = Math.min(3_600_000, performance.now() - play.startedAt);
      play.fields.wish = wish;
      note(state);
      note('wish');
      flush();
    },
    act(name) {
      note(name);
      plan(LATER_SEND);
    },
    async react(reaction) {
      const play = current();
      if (!play || !active) return false;
      play.fields.reaction = reaction;
      note(`react-${reaction}`);
      flush();
      await queue;
      return !play.dirty;
    },
    comment(message, name) {
      // One after the other: every message needs its own place, and the limit counts those still on their way.
      const answer = letters.then(() => post(message, name));
      letters = answer.catch(() => undefined);
      return answer;
    },
  };
}
