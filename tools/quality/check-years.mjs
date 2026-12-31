// Project rule: everything of one year lives in years/<year>/, and what all years share never names a special year or its games.
// Usage: npm run check:years
import { execSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { editions } from '../../shared/configuration/editions.ts';

const files = execSync('git ls-files --cached --others --exclude-standard', { encoding: 'utf8' }).split('\n').filter((file) => file !== '' && existsSync(file));
const shared = files.filter((file) => !file.startsWith('years/'));
const problems = shared.filter((file) => /(^|\/)20\d\d(\/|$)/.test(file)).map((file) => `${file} belongs into the folder of its year`);

const manifests = await Promise.all(editions.map(({ year }) => import(pathToFileURL(`years/${year}/configuration/manifest.ts`).href)));
const slugs = manifests.flatMap(({ manifest }) => manifest.games.map((game) => game.slug));
const special = new RegExp(`years/20\\d\\d|${slugs.join('|')}`);
/** Documents may give examples, and tests of the database need a few invented records. */
const EXCEPT = [/\.md$/, /\.test\.ts$/, /^backend\/tests\//, /^package-lock\.json$/];
const CODE = /\.(ts|mts|js|mjs|css|html|py|sh|json|yml|yaml)$/;
for (const file of shared.filter((name) => CODE.test(name) && !EXCEPT.some((rule) => rule.test(name)))) {
  readFileSync(file, 'utf8').split('\n').forEach((line, index) => {
    const found = special.exec(line);
    if (found) problems.push(`${file}:${index + 1} names "${found[0]}"`);
  });
}

for (const problem of problems) console.error(problem);
console.log(`${shared.length} shared files, ${files.length - shared.length} files of ${editions.length} ${editions.length === 1 ? 'year' : 'years'}, ${problems.length} mixed up`);
process.exit(problems.length > 0 ? 1 : 0);
