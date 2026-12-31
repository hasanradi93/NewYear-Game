// Deletes the test records of one year: everything that arrived before a certain moment, everything that the same phones and computers did
// later, and marked tests ("qa" visitors) of any time. All other visits from after that moment stay.
//
//   node backend/provision/clear-visits.mjs 2027 2026-12-31T20:00             counts them and deletes nothing
//   node backend/provision/clear-visits.mjs 2027 2026-12-31T20:00 --delete    deletes them for ever
//
// The time is the local time of this computer. It needs the signed-in Firebase CLI ("firebase login").
// The settings of the year, the list of owners, the stored summaries and the diary are never touched.
import { connect } from './firebase-cli.mjs';

const [year, until] = process.argv.slice(2);
const before = new Date(until ?? '');
if (!/^20\d\d$/.test(year ?? '') || Number.isNaN(before.getTime())) throw new Error('Give a year and a time: 2027 2026-12-31T20:00');
const deleting = process.argv.includes('--delete');
/** Records that are deleted at the same time. */
const HANDS = 12;

const early = ({ fields }) => new Date(fields.at.timestampValue) < before;
const visitor = ({ fields }) => fields.visitor?.stringValue ?? '';

const database = await connect('newyear-game-razov');
const kinds = ['plays', 'sessions', 'comments'];
const records = await Promise.all(kinds.map((kind) => database.listAll(`editions/${year}/${kind}`)));
const testers = new Set(records.flat().filter(early).map(visitor));
let total = 0;
for (const [index, kind] of kinds.entries()) {
  const all = records[index];
  const tests = all.filter((entry) => early(entry) || testers.has(visitor(entry)) || visitor(entry).startsWith('qa'));
  const later = tests.filter((entry) => !early(entry)).length;
  console.log(`${kind}: ${tests.length} of ${all.length} are tests: ${tests.length - later} from before ${before.toLocaleString('en-GB')}, ${later} later ones by the same testers. ${all.length - tests.length} stay`);
  total += tests.length;
  if (!deleting) continue;
  for (let first = 0; first < tests.length; first += HANDS) await Promise.all(tests.slice(first, first + HANDS).map((entry) => database.remove(entry.name)));
}
if (deleting) {
  await database.save(`audit/clean-up-${Date.now()}`, { who: 'clear-visits.mjs', what: 'clean-up', detail: `${total} test records of ${year}, from before ${before.toISOString()} or by the same testers`, at: new Date() });
  console.log(`${total} records deleted. The dashboard still remembers them in the owner's browser: press "Sign out" there once.`);
} else {
  console.log(`${total} records would be deleted. Add --delete to do it.`);
}
