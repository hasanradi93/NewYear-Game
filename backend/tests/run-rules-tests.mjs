// Starts the free local database, runs the rule tests against it and stops it again.
// Needs Java. Usage: npm run test:rules
import { spawnSync } from 'node:child_process';
import { stopLocalDatabase } from './stop-local-database.mjs';

const has = spawnSync('firebase', ['--version'], { shell: true, stdio: 'ignore' }).status === 0;
const cli = has ? 'firebase' : 'npx --yes firebase-tools@15.25.1';
const command = `${cli} emulators:exec --only firestore --project demo-newyear-game "npx vitest run --config backend/tests/vitest.config.ts"`;
const { status } = spawnSync(command, { shell: true, stdio: 'inherit' });
stopLocalDatabase();
process.exit(status ?? 1);
