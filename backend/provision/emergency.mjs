// The emergency brake. It works without the dashboard, also when the free day of the database is used up.
//   npm run emergency:close    players can store nothing any more. The games still work, the owner can still read and delete
//   npm run emergency:open     back to normal
// Needs the owner's own sign-in: firebase login
import { spawnSync } from 'node:child_process';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';

const RULES = 'backend/policies/firestore.rules';
const SWITCH = 'function doorIsOpen() {\n      return true;';
const how = process.argv[2];
if (!['open', 'close'].includes(how)) throw new Error('Usage: node backend/provision/emergency.mjs open|close');

const project = JSON.parse(readFileSync('.firebaserc', 'utf8')).projects.default;
const rules = readFileSync(RULES, 'utf8').replaceAll('\r\n', '\n');
if (!rules.includes(SWITCH)) throw new Error(`The switch was not found in ${RULES}`);

// The command line tool reads its settings from a file next to the project, so this one exists only for a moment.
const settings = '.emergency.json';
const closed = '.emergency.rules';
try {
  writeFileSync(closed, how === 'close' ? rules.replace(SWITCH, SWITCH.replace('true', 'false')) : rules);
  writeFileSync(settings, JSON.stringify({ firestore: { rules: closed } }));
  if (process.argv.includes('--dry-run')) console.log(readFileSync(closed, 'utf8').match(/function doorIsOpen\(\) \{\s*(.*)/)[1]);
  else {
    const { status } = spawnSync(`firebase deploy --only firestore:rules --project ${project} --config ${settings}`, { shell: true, stdio: 'inherit' });
    if (status !== 0) process.exitCode = 1;
    else console.log(how === 'close' ? 'Closed. Players can store nothing now.' : 'Open again.');
  }
} finally {
  rmSync(closed, { force: true });
  rmSync(settings, { force: true });
}
