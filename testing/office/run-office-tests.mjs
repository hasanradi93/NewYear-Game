// Starts the local database and sign-in, runs the dashboard tests and stops everything again. Usage: npm run test:office [-- -g flood]
import { spawnSync } from 'node:child_process';
import { stopLocalDatabase } from '../../backend/tests/stop-local-database.mjs';

const tests = ['npx playwright test --config testing/office/playwright.config.ts', ...process.argv.slice(2)].join(' ');
const running = await fetch('http://127.0.0.1:8085').then(() => true, () => false);
const hasTool = spawnSync('firebase', ['--version'], { shell: true, stdio: 'ignore' }).status === 0;
const tool = hasTool ? 'firebase' : 'npx --yes firebase-tools@15.25.1';
const command = running ? tests : `${tool} emulators:exec --only firestore,auth --project demo-newyear-game "${tests}"`;
const { status } = spawnSync(command, { shell: true, stdio: 'inherit' });
if (!running) stopLocalDatabase();
process.exit(status ?? 1);
