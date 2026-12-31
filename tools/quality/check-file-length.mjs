// Project rule: no source file is longer than 200 lines. Usage: npm run check:lines
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const LIMIT = 200;
const SOURCE = /\.(ts|mts|js|mjs|css|html|py|sh|rules|yml|yaml)$/;
/** Generated files and other people's code are not ours to split. */
const EXCEPT = [/^tools\/vendor\//, /^node_modules\//, /^dist\//];

const files = execSync('git ls-files --cached --others --exclude-standard', { encoding: 'utf8' }).split('\n').filter((file) => SOURCE.test(file) && !EXCEPT.some((rule) => rule.test(file)));
const lengths = files.flatMap((file) => {
  try {
    return [{ file, lines: readFileSync(file, 'utf8').replace(/\n$/, '').split('\n').length }];
  } catch {
    return []; // Deleted, but not committed yet.
  }
});
const long = lengths.filter(({ lines }) => lines > LIMIT);
for (const { file, lines } of long) console.error(`${file} has ${lines} lines (limit ${LIMIT})`);
const longest = lengths.reduce((most, entry) => (entry.lines > most.lines ? entry : most), { file: '', lines: 0 });
console.log(`${lengths.length} source files, longest is ${longest.file} with ${longest.lines} lines`);
process.exit(long.length > 0 ? 1 : 0);
