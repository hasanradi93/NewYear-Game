// Runs the dashboard on this computer with an empty local database and 700 invented visits. The real database is not touched.
// Needs Java and the Firebase tool. Usage: npm run office:local     Stop with Ctrl+C.
import { spawn, spawnSync } from 'node:child_process';
import { stopLocalDatabase } from '../../backend/tests/stop-local-database.mjs';

const hasTool = spawnSync('firebase', ['--version'], { shell: true, stdio: 'ignore' }).status === 0;
const tool = hasTool ? 'firebase' : 'npx --yes firebase-tools@15.25.1';
const answers = (address) => fetch(address).then(() => true, () => false);

async function waitFor(address, name) {
  for (let second = 0; second < 90; second += 1) {
    if (await answers(address)) return;
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  throw new Error(`${name} did not start`);
}

const running = [];
const start = (command) => running.push(spawn(command, { shell: true, stdio: ['ignore', 'ignore', 'inherit'] }));
const stop = () => {
  for (const program of running) program.kill();
  stopLocalDatabase();
  process.exit();
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);

if (!(await answers('http://127.0.0.1:8085'))) start(`${tool} emulators:start --only firestore,auth --project demo-newyear-game`);
if (!(await answers('http://127.0.0.1:5270/NewYear-Game/'))) start('npx vite --host 127.0.0.1');
await waitFor('http://127.0.0.1:8085', 'The local database');
await waitFor('http://127.0.0.1:9099', 'The local sign-in');
spawnSync('node testing/office/seed-local-office.mjs 700', { shell: true, stdio: 'inherit' });
console.log('\nOpen http://127.0.0.1:5270/NewYear-Game/admin/?emulator=owner@example.com');
console.log('Any other address after "emulator=" shows what a stranger sees.\n');
