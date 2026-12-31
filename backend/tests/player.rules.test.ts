import type { RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, setDoc, updateDoc, type Firestore } from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { Write } from '@shared/analytics/firestore-rest';
import { createDatabase, createPlayer, guestWrite, hoursAgo, pause, peek, seed, send } from './database';

let database: RulesTestEnvironment;
beforeAll(async () => { database = await createDatabase(); });
beforeEach(() => seed(database));
afterAll(() => database.cleanup());

const OK = 200;
const REFUSED = 403;

describe('a normal visit', () => {
  it('stores the session, the play, its progress and a message', async () => {
    const player = createPlayer();
    expect(await send([player.sessionWrite(), player.playWrite()])).toBe(OK);
    await pause(450);
    expect(await send([player.playUpdate({})])).toBe(OK);
    await pause(450);
    const done = { state: 'completed', ms: 61000, wish: 'road-3', log: 'chosen:0 started:900 completed:61900 wish:61900' };
    expect(await send([player.playUpdate(done)])).toBe(OK);
    await pause(450);
    expect(await send([player.playUpdate({ ...done, reaction: 'love', log: `${done.log} copy-wish:70000` })])).toBe(OK);
    expect(await send([player.playWrite({ how: 'another', game: 'magical-wish' }, 1)])).toBe(OK);
    expect(await send([player.commentWrite()])).toBe(OK);
  });
});

describe('players cannot look', () => {
  it.each(['editions/2027', 'editions/2027/sessions', 'editions/2027/plays', 'editions/2027/comments', 'admins', 'admins/owner@example.com', 'audit', 'archives/2027'])('refuses reading %s', async (path) => {
    expect(await peek(path)).toBe(REFUSED);
  });

  it('refuses reading even their own records', async () => {
    const player = createPlayer();
    await send([player.sessionWrite(), player.playWrite()]);
    expect(await peek(`editions/2027/plays/${player.session}_0`)).toBe(REFUSED);
  });
});

describe('invented or broken records are refused', () => {
  it.each([
    ['unknown device', { device: 'toaster' }],
    ['unknown browser', { browser: '<script>alert(1)</script>' }],
    ['long country', { country: 'Lebanon' }],
    ['negative visits', { visit: -1 }],
    ['extra field', { email: 'someone@example.com' }],
    ['wrong visitor id', { visitor: 'short' }],
  ])('session with %s', async (_name, change) => {
    expect(await send([createPlayer().sessionWrite(change)])).toBe(REFUSED);
  });

  it('refuses a time chosen by the player', async () => {
    const write = createPlayer().sessionWrite({ at: 1 });
    expect(await send([{ ...write, stamps: [] }])).toBe(REFUSED);
  });

  it.each([
    ['unknown game', { game: 'casino' }],
    ['unknown state', { state: 'won' }],
    ['huge duration', { ms: 99_999_999 }],
    ['code in the log', { log: '<img src=x>' }],
    ['very long log', { log: 'a'.repeat(1001) }],
    ['unknown reaction', { reaction: 'angry' }],
    ['strange wish id', { wish: 'DROP TABLE' }],
    ['another visitor', { visitor: 'A'.repeat(20) }],
  ])('play with %s', async (_name, change) => {
    const player = createPlayer();
    await send([player.sessionWrite()]);
    expect(await send([player.playWrite(change)])).toBe(REFUSED);
  });

  it('refuses a play or message without a session', async () => {
    expect(await send([createPlayer().playWrite()])).toBe(REFUSED);
    expect(await send([createPlayer().commentWrite()])).toBe(REFUSED);
  });

  it('accepts a message from someone who asked not to be counted', async () => {
    expect(await send([guestWrite(3)])).toBe(OK);
    expect(await send([guestWrite(3)]), 'the place is taken').not.toBe(OK);
    expect(await send([createPlayer().playWrite({ visitor: 'guestABCDEFGHIJ12345' })])).toBe(REFUSED);
  });

  it.each([
    ['empty text', { text: '' }],
    ['long text', { text: 'a'.repeat(401) }],
    ['long name', { name: 'a'.repeat(25) }],
    ['a chosen status', { status: 'favourite' }],
  ])('message with %s', async (_name, change) => {
    const player = createPlayer();
    await send([player.sessionWrite()]);
    expect(await send([player.commentWrite(change)])).toBe(REFUSED);
  });
});

describe('floods', () => {
  const many = (amount: number, write: (index: number) => Write): Write[] => Array.from({ length: amount }, (_, index) => write(index));

  it('refuses many visits in one request, and stores none of them', async () => {
    expect(await send(many(30, () => createPlayer().sessionWrite()))).toBe(REFUSED);
    expect(await send(many(10, () => createPlayer().sessionWrite()))).toBe(OK);
  });

  it('gives all guests together only ten places in five minutes', async () => {
    expect(await send(many(40, (index) => guestWrite(index)))).toBe(REFUSED);
    expect(await send([guestWrite(1, 5)])).toBe(REFUSED);
    expect(await send([guestWrite(1, -5)])).toBe(REFUSED);
    expect(await send([guestWrite(1, 0, { visitor: 'A'.repeat(20) })])).toBe(REFUSED);
    expect(await send([createPlayer().commentWrite({ visitor: 'guestABCDEFGHIJ12345' })]), 'a guest cannot invent an own place').toBe(REFUSED);
  });

  it('refuses many changes in one request', async () => {
    const players = Array.from({ length: 24 }, () => createPlayer());
    for (const player of players) expect(await send([player.sessionWrite(), player.playWrite()])).toBe(OK);
    await pause(450);
    expect(await send(players.map((player) => player.playUpdate({})))).toBe(REFUSED);
    expect(await send(players.slice(0, 12).map((player) => player.playUpdate({})))).toBe(OK);
  });

  it('accepts a long evening without a connection: one visit with twelve games', async () => {
    const player = createPlayer();
    expect(await send([player.sessionWrite(), ...many(12, (index) => player.playWrite({}, index))])).toBe(OK);
  });

  it('refuses changes to older plays while counting is paused', async () => {
    const player = createPlayer();
    await send([player.sessionWrite(), player.playWrite()]);
    await database.withSecurityRulesDisabled((context) => updateDoc(doc(context.firestore() as unknown as Firestore, 'editions/2027'), { open: false }));
    await pause(450);
    expect(await send([player.playUpdate({})])).toBe(REFUSED);
    expect(await send([guestWrite(5)])).toBe(REFUSED);
  });
});

describe('limits', () => {
  it('stops after 30 plays and 5 messages', async () => {
    const player = createPlayer();
    await send([player.sessionWrite()]);
    expect(await send([player.playWrite({}, 29)])).toBe(OK);
    expect(await send([player.playWrite({}, 30)])).toBe(REFUSED);
    expect(await send([player.playWrite({}, '01')])).toBe(REFUSED);
    expect(await send([player.commentWrite({}, 4)])).toBe(OK);
    expect(await send([player.commentWrite({}, 5)])).toBe(REFUSED);
  });

  it('refuses a flood of changes, going backwards and shrinking the log', async () => {
    const player = createPlayer();
    await send([player.sessionWrite(), player.playWrite({ state: 'completed', log: 'chosen:0 completed:5' })]);
    expect(await send([player.playUpdate({ state: 'completed', log: 'chosen:0 completed:5 a:6' })])).toBe(REFUSED);
    await pause(450);
    expect(await send([player.playUpdate({ state: 'started', log: 'chosen:0 completed:5 a:6' })])).toBe(REFUSED);
    expect(await send([player.playUpdate({ state: 'completed', log: 'x' })])).toBe(REFUSED);
    expect(await send([player.playUpdate({ state: 'completed', log: 'chosen:0 completed:5 a:6', game: 'magical-wish' })])).toBe(REFUSED);
  });

  it('refuses changes after six hours', async () => {
    const player = createPlayer();
    await database.withSecurityRulesDisabled((context) =>
      setDoc(doc(context.firestore(), 'editions/2027/plays', `${player.session}_0`), { state: 'chosen', log: 'chosen:0', at: hoursAgo(7), endAt: hoursAgo(7) }),
    );
    expect(await send([player.playUpdate({})])).toBe(REFUSED);
  });

  it('collects nothing when the edition is paused or does not exist', async () => {
    expect(await send([createPlayer(2031).sessionWrite()])).toBe(REFUSED);
    await seed(database, false);
    expect(await send([createPlayer().sessionWrite()])).toBe(REFUSED);
  });

  it('refuses writing anywhere else', async () => {
    for (const path of ['admins/me@example.com', 'editions/2027', 'editions/2099', 'audit/one', 'archives/2027', 'other/thing']) {
      expect(await send([{ path, fields: { open: true }, stamps: [], create: true }])).not.toBe(OK);
    }
  });
});
