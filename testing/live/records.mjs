// Shows the newest automatic test visits in the real database, to prove that statistics arrive.
// Needs the owner's signed-in Firebase CLI. Usage: node testing/live/records.mjs [year]
import { connect } from '../../backend/provision/firebase-cli.mjs';
import { currentYear } from '../../shared/configuration/editions.ts';

const [year = currentYear] = process.argv.slice(2);
const database = await connect('newyear-game-razov');
const value = (field) => Object.values(field ?? {})[0];
for (const kind of ['sessions', 'plays', 'comments']) {
  const documents = await database.list(`editions/${year}/${kind}`);
  const tests = documents.filter((document) => String(value(document.fields.visitor)).startsWith('qa'));
  console.log(`${kind}: ${documents.length} records, ${tests.length} from tests`);
  const newest = tests.sort((a, b) => String(value(b.fields.at)).localeCompare(String(value(a.fields.at))))[0];
  if (newest) console.log(Object.fromEntries(Object.entries(newest.fields).map(([name, field]) => [name, value(field)])));
}
