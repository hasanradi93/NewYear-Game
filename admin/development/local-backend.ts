import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, GoogleAuthProvider, initializeAuth, inMemoryPersistence, signInWithCredential } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore/lite';
import type { Connection } from '../data/connection';

/**
 * Development only: `npm run office:local` starts a database on this computer with invented visits, and this
 * connects the dashboard to it. The published website does not contain this file.
 */
export async function connectLocal(): Promise<Connection> {
  const app = initializeApp({ projectId: 'demo-newyear-game', apiKey: 'local' });
  const auth = initializeAuth(app, { persistence: inMemoryPersistence });
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  const store = getFirestore(app);
  connectFirestoreEmulator(store, '127.0.0.1', 8085);
  const email = new URLSearchParams(location.search).get('emulator') || 'owner@example.com';
  await signInWithCredential(auth, GoogleAuthProvider.credential(JSON.stringify({ sub: email, email, email_verified: true })));
  return { auth, store };
}
