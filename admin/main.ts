import { signInWithGoogle, watchAccess, type Access } from './authentication/sign-in';
import { createGate } from './authentication/gate';
import { openOffice } from './dashboard/office-page';
import { connect, type Connection } from './data/connection';

async function start(root: HTMLElement): Promise<void> {
  const connection: Connection = import.meta.env.DEV && new URLSearchParams(location.search).has('emulator')
    ? await (await import('./development/local-backend')).connectLocal()
    : connect();
  const gate = createGate(() => signInWithGoogle(connection));
  let current: { close(): void } | null = null;

  watchAccess(connection, (access: Access) => {
    current?.close();
    current = null;
    if (access.state === 'open') {
      current = openOffice(root, connection, access.email);
      return;
    }
    gate.show(access.state);
    root.replaceChildren(gate.root);
  });
}

const root = document.getElementById('office');
if (root) void start(root);
