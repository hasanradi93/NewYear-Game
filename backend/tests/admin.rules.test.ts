import { assertFails, assertSucceeds, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, deleteDoc, doc, getDoc, getDocs, orderBy, query, serverTimestamp, setDoc, Timestamp, updateDoc, where, type Firestore } from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';
import { ADMIN, createDatabase, createPlayer, seed, send } from './database';

let database: RulesTestEnvironment;
beforeAll(async () => { database = await createDatabase(); });
beforeEach(() => seed(database));
afterAll(() => database.cleanup());

const hoursAgo = (hours: number): number => Math.floor(Date.now() / 1000) - hours * 3600;
const as = (claims: Record<string, unknown>): Firestore =>
  database.authenticatedContext('some-user', { auth_time: hoursAgo(1), ...claims }).firestore() as unknown as Firestore;
const google = { sign_in_provider: 'google.com' };
const owner = (): Firestore => as({ email: ADMIN, email_verified: true, firebase: google });

const intruders: [string, () => Firestore][] = [
  ['a visitor who is not signed in', () => database.unauthenticatedContext().firestore() as unknown as Firestore],
  ['another Google account', () => as({ email: 'stranger@example.com', email_verified: true, firebase: google })],
  ['an unverified account with the owner’s address', () => as({ email: ADMIN, email_verified: false, firebase: google })],
  ['a password account with the owner’s address', () => as({ email: ADMIN, email_verified: true, firebase: { sign_in_provider: 'password' } })],
  ['a similar address', () => as({ email: `x${ADMIN}`, email_verified: true, firebase: google })],
  ['the owner’s own sign-in from yesterday', () => as({ email: ADMIN, email_verified: true, firebase: google, auth_time: hoursAgo(13) })],
  ['an anonymous account', () => as({ firebase: { sign_in_provider: 'anonymous' } })],
];

describe.each(intruders)('%s', (_name, connect) => {
  it('sees nothing and changes nothing', async () => {
    const player = createPlayer();
    await send([player.sessionWrite(), player.playWrite(), player.commentWrite()]);
    const store = connect();
    for (const kind of ['sessions', 'plays', 'comments']) await assertFails(getDocs(collection(store, 'editions/2027', kind)));
    await assertFails(getDoc(doc(store, 'editions/2027')));
    await assertFails(getDoc(doc(store, 'admins', ADMIN)));
    await assertFails(getDocs(collection(store, 'audit')));
    await assertFails(getDoc(doc(store, 'archives/2027')));
    await assertFails(deleteDoc(doc(store, 'editions/2027/plays', `${player.session}_0`)));
    await assertFails(updateDoc(doc(store, 'editions/2027'), { open: false }));
    await assertFails(setDoc(doc(store, 'admins', 'stranger@example.com'), { role: 'owner' }));
    await assertFails(setDoc(doc(store, 'audit/one'), { who: ADMIN, what: 'sign-in', detail: '', at: serverTimestamp() }));
  });
});

describe('the administrator', () => {
  it('reads everything the dashboard needs', async () => {
    const player = createPlayer();
    await send([player.sessionWrite(), player.playWrite(), player.commentWrite()]);
    const store = owner();
    await assertSucceeds(getDoc(doc(store, 'admins', ADMIN)));
    await assertSucceeds(getDocs(collection(store, 'editions')));
    await assertSucceeds(getDocs(query(collection(store, 'editions/2027/plays'), where('endAt', '>', Timestamp.fromMillis(0)), orderBy('endAt'))));
    await assertSucceeds(getDocs(collection(store, 'editions/2027/sessions')));
    await assertSucceeds(getDocs(collection(store, 'editions/2027/comments')));
    await assertSucceeds(getDocs(collection(store, 'archives')));
  });

  it('moderates messages but cannot rewrite them', async () => {
    const player = createPlayer();
    await send([player.sessionWrite(), player.commentWrite()]);
    const message = doc(owner(), 'editions/2027/comments', `${player.session}_0`);
    await assertSucceeds(updateDoc(message, { status: 'favourite' }));
    await assertFails(updateDoc(message, { text: 'changed' }));
    await assertFails(updateDoc(message, { status: 'published' }));
    await assertSucceeds(deleteDoc(message));
  });

  it('pauses an edition but cannot change its games', async () => {
    const store = owner();
    await assertSucceeds(updateDoc(doc(store, 'editions/2027'), { open: false }));
    await assertFails(updateDoc(doc(store, 'editions/2027'), { games: [] }));
    await assertFails(deleteDoc(doc(store, 'editions/2027')));
  });

  it('cannot falsify player statistics', async () => {
    const player = createPlayer();
    await send([player.sessionWrite(), player.playWrite()]);
    const store = owner();
    await assertFails(updateDoc(doc(store, 'editions/2027/sessions', player.session), { country: 'FR' }));
    await assertFails(updateDoc(doc(store, 'editions/2027/plays', `${player.session}_0`), { game: 'magical-wish' }));
  });

  it('keeps an honest diary of its own actions', async () => {
    const store = owner();
    const entry = { who: ADMIN, what: 'export', detail: '2027 plays', at: serverTimestamp() };
    await assertSucceeds(setDoc(doc(store, 'audit/one'), entry));
    await assertFails(setDoc(doc(store, 'audit/two'), { ...entry, who: 'someone@example.com' }));
    await assertFails(setDoc(doc(store, 'audit/three'), { ...entry, at: Timestamp.fromMillis(5) }));
    await assertFails(updateDoc(doc(store, 'audit/one'), { detail: 'nothing' }));
    await assertFails(deleteDoc(doc(store, 'audit/one')));
  });

  it('stores yearly summaries', async () => {
    const store = owner();
    await assertSucceeds(setDoc(doc(store, 'archives/2027'), { year: 2027, summary: '{}', at: serverTimestamp() }));
    await assertFails(setDoc(doc(store, 'archives/last-year'), { year: 2027, summary: '{}', at: serverTimestamp() }));
    await assertFails(setDoc(doc(store, 'admins', 'second@example.com'), { role: 'owner' }));
  });
});
