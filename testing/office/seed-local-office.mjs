// Fills the database emulator with invented visits, to develop and test the dashboard.
// Runs only against the emulator on this computer: node testing/office/seed-local-office.mjs [visits]
import { manifest, year } from '../tools/edition.ts';

const ROOT = 'projects/demo-newyear-game/databases/(default)/documents';
const visits = Number(process.argv[2] ?? 700);

let seed = 42;
/** The same invented visits every time (mulberry32). */
const random = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let mixed = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
  return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
};
const pick = (weighted) => {
  let place = random() * weighted.reduce((sum, [, weight]) => sum + weight, 0);
  return weighted.find(([, weight]) => (place -= weight) < 0)?.[0] ?? weighted[0][0];
};
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
const id = (length = 20) => Array.from({ length }, () => LETTERS[Math.floor(random() * LETTERS.length)]).join('');

const value = (entry) => {
  if (entry instanceof Date) return { timestampValue: entry.toISOString() };
  if (Array.isArray(entry)) return { arrayValue: { values: entry.map(value) } };
  if (typeof entry === 'boolean') return { booleanValue: entry };
  return typeof entry === 'number' ? { integerValue: String(Math.round(entry)) } : { stringValue: entry };
};
const writes = [];
const add = (path, fields) => writes.push({ update: { name: `${ROOT}/${path}`, fields: Object.fromEntries(Object.entries(fields).map(([name, entry]) => [name, value(entry)])) } });

/** Some games are more popular than others. */
const GAMES = manifest.games.map(({ slug }, index) => [slug, [5, 4, 3, 2, 4][index] ?? 3]);
/** Real wishes, so the dashboard can show their words. */
const wishes = Object.fromEntries(await Promise.all(manifest.games.map(async ({ slug }) => [slug, Object.values(await import(`../../years/${year}/wishes/${slug}.ts`))[0]])));
const MESSAGES = ['This made my mother cry (happy tears)!', 'كل عام وأنتم بخير', 'The fox!!! ❤️', 'Bonne année à toute la famille', '=SUM(1,2) nice try', '<b>Happy New Year</b> <script>alert(1)</script>', 'My kids played it nine times.'];

add('admins/owner@example.com', { role: 'owner' });
add(`editions/${year}`, { name: manifest.name, open: true, games: GAMES.map(([game]) => game) });

const people = Array.from({ length: Math.round(visits * 0.7) }, () => ({
  visitor: id(), visit: 0,
  ...pick([[{ device: 'phone', os: 'Android', browser: 'WhatsApp' }, 4], [{ device: 'phone', os: 'iOS', browser: 'Safari' }, 4], [{ device: 'phone', os: 'Android', browser: 'Chrome' }, 5], [{ device: 'phone', os: 'iOS', browser: 'Instagram' }, 2], [{ device: 'desktop', os: 'Windows', browser: 'Chrome' }, 2], [{ device: 'tablet', os: 'iOS', browser: 'Safari' }, 1]]),
  lang: pick([['en', 5], ['ar', 4], ['fr', 2]]),
  ref: pick([['whatsapp', 8], ['instagram', 4], ['direct', 5], ['facebook', 1], ['telegram', 1]]),
  country: pick([['LB', 9], ['AE', 4], ['FR', 3], ['SA', 3], ['US', 2], ['DE', 2], ['QA', 1], ['CA', 1], ['EG', 1], ['GB', 1], ['TR', 1], ['ZZ', 1]]),
}));

const now = Date.now();
for (let index = 0; index < visits; index += 1) {
  const person = people[index % people.length];
  person.visit += 1;
  const at = new Date(now - (random() ** 2.2) * 9 * 86_400_000);
  const session = id();
  add(`editions/${year}/sessions/${session}`, { v: 1, ...person, at });
  let clock = at.getTime() + 3000;
  const rounds = pick([[0, 1], [1, 6], [2, 3], [3, 1]]);
  for (let round = 0; round < rounds; round += 1) {
    const game = pick(GAMES);
    const state = pick([['completed', 12], ['skipped', 1], ['started', 3], ['chosen', 2]]);
    const ms = state === 'completed' ? 38_000 + random() * 50_000 : state === 'skipped' ? 15_000 : 0;
    let log = 'chosen:0';
    if (state !== 'chosen') log += ' started:6200';
    if (ms) log += ` ${state}:${Math.round(6200 + ms)} wish:${Math.round(6200 + ms)}`;
    const after = 6200 + ms + 5000;
    if (ms && random() < 0.35) log += ` ${pick([['share-whatsapp', 6], ['share-picture', 2], ['copy-year-link', 1], ['share-telegram', 1]])}:${Math.round(after)}`;
    if (ms && random() < 0.2) log += ` copy-wish:${Math.round(after + 900)}`;
    if (ms && random() < 0.18) log += ` save-card:${Math.round(after + 1900)}`;
    const reaction = ms && random() < 0.3 ? pick([['love', 5], ['smile', 3], ['laugh', 2], ['touched', 2], ['party', 2]]) : '';
    add(`editions/${year}/plays/${session}_${round}`, {
      v: 1, session, visitor: person.visitor, game, how: round === 0 ? pick([['random', 6], ['direct', 2]]) : pick([['another', 4], ['replay', 2]]), state, ms,
      wish: ms ? wishes[game][Math.floor(random() * wishes[game].length)].id : '', reaction, log, at: new Date(clock), endAt: new Date(clock + after + 4000),
    });
    if (ms && random() < 0.05) {
      add(`editions/${year}/comments/${session}_${round}`, { v: 1, session, visitor: person.visitor, game, name: pick([['Sara', 1], ['', 2], ['سارة', 1]]), text: MESSAGES[Math.floor(random() * MESSAGES.length)], status: 'new', at: new Date(clock + after) });
    }
    clock += after + 9000;
  }
}

for (let start = 0; start < writes.length; start += 400) {
  const response = await fetch(`http://127.0.0.1:8085/v1/${ROOT}:commit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer owner' },
    body: JSON.stringify({ writes: writes.slice(start, start + 400) }),
  });
  if (!response.ok) throw new Error(`${response.status} ${await response.text()}`);
}
console.log(`Stored ${writes.length} records for ${visits} invented visits`);
