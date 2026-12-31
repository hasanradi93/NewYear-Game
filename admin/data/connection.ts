import { initializeApp } from 'firebase/app';
import { browserPopupRedirectResolver, inMemoryPersistence, initializeAuth, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore/lite';
import { backend } from '@shared/configuration/backend';

export interface Connection {
  readonly auth: Auth;
  readonly store: Firestore;
}

/**
 * Connect to the managed backend. The web key only names the project. What an account may see is decided
 * by the database rules on the server. The sign-in lives only in this open page: other pages of the same web address
 * cannot find it, and loading the page again asks for Google again.
 */
export function connect(): Connection {
  const app = initializeApp({ ...backend, apiKey: String(import.meta.env.VITE_FIREBASE_WEB_KEY ?? 'missing') });
  const auth = initializeAuth(app, { persistence: inMemoryPersistence, popupRedirectResolver: browserPopupRedirectResolver });
  return { auth, store: getFirestore(app) };
}
