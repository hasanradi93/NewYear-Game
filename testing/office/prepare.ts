import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../..', import.meta.url));

/** Start every run with an empty local database and the same 700 invented visits. */
export default async function prepare(): Promise<void> {
  await fetch('http://127.0.0.1:8085/emulator/v1/projects/demo-newyear-game/databases/(default)/documents', { method: 'DELETE' });
  execSync('node testing/office/seed-local-office.mjs 700', { cwd: root, stdio: 'inherit' });
}
