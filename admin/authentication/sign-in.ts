import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore/lite';
import type { Connection } from '../data/connection';

export type Access = { state: 'signed-out' } | { state: 'refused' } | { state: 'offline' } | { state: 'open'; email: string };

/**
 * Ask the database whether this account is the administrator. The page itself decides nothing:
 * for any other account the server refuses this question and every later request as well.
 */
async function checkAccess({ store }: Connection, user: User | null): Promise<Access> {
  if (!user?.email) return { state: 'signed-out' };
  try {
    const entry = await getDoc(doc(store, 'admins', user.email));
    return entry.exists() ? { state: 'open', email: user.email } : { state: 'refused' };
  } catch (error) {
    return (error as { code?: string }).code === 'permission-denied' ? { state: 'refused' } : { state: 'offline' };
  }
}

export function watchAccess(connection: Connection, onChange: (access: Access) => void): () => void {
  return onAuthStateChanged(connection.auth, async (user) => {
    const access = await checkAccess(connection, user);
    // A stranger's account is not only signed out but removed, so we keep no address of people who only tried the door.
    if (access.state === 'refused') await user?.delete().catch(() => signOut(connection.auth));
    if (access.state !== 'signed-out' || !user) onChange(access);
  });
}

export async function signInWithGoogle({ auth }: Connection): Promise<string | null> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  try {
    await signInWithPopup(auth, provider);
    return null;
  } catch (error) {
    const code = (error as { code?: string }).code ?? '';
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return null;
    if (code === 'auth/popup-blocked') return 'Your browser blocked the Google window. Allow pop-ups for this page and try again.';
    return `Google sign-in did not work (${code || 'unknown reason'}). Please try again.`;
  }
}

export const leave = ({ auth }: Connection): Promise<void> => signOut(auth);
