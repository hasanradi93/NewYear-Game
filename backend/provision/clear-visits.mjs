// Deletes the test records of one year: everything that arrived before a certain moment, and marked tests ("qa" visitors) of any time.
// Real visits from after that moment always stay.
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
const marked = ({ fields }) => (fields.visitor?.stringValue ?? '').startsWith('qa');

const database = await connect('newyear-game-razov');
let total = 0;
for (const kind of ['plays', 'sessions', 'comments']) {
  const all = await database.listAll(`editions/${year}/${kind}`);
  const tests = all.filter((entry) => early(entry) || marked(entry));
  const later = tests.filter((entry) => !early(entry)).length;
  console.log(`${kind}: ${tests.length} of ${all.length} are tests: ${tests.length - later} from before ${before.toLocaleString('en-GB')}, ${later} marked ones from later. ${all.length - tests.length} stay`);
  total += tests.length;
  if (!deleting) continue;
  for (let first = 0; first < tests.length; first += HANDS) await Promise.all(tests.slice(first, first + HANDS).map((entry) => database.remove(entry.name)));
}
if (deleting) {
  await database.save(`audit/clean-up-${Date.now()}`, { who: 'clear-visits.mjs', what: 'clean-up', detail: `${total} test records of ${year}, from before ${before.toISOString()} or marked`, at: new Date() });
  console.log(`${total} records deleted.`);
} else {
  console.log(`${total} records would be deleted. Add --delete to do it.`);
}
