import { initializeApp } from 'firebase/app';
import { browserPopupRedirectResolver, browserSessionPersistence, initializeAuth, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore/lite';
import { backend } from '@shared/configuration/backend';

export interface Connection {
  readonly auth: Auth;
  readonly store: Firestore;
}

/**
 * Connect to the managed backend. The web key only names the project. What an account may see is decided
 * by the database rules on the server. Closing the tab signs the administrator out.
 */
export function connect(): Connection {
  const app = initializeApp({ ...backend, apiKey: String(import.meta.env.VITE_FIREBASE_WEB_KEY ?? 'missing') });
  const auth = initializeAuth(app, { persistence: browserSessionPersistence, popupRedirectResolver: browserPopupRedirectResolver });
  return { auth, store: getFirestore(app) };
}
