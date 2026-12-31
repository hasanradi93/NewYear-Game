// Finds the same six lines in different files, because copied code belongs into one shared place.
// Usage: node tools/quality/find-copies.mjs     Short repeated forms are normal; look at the long ones.
import { execSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';

const LINES = 6;
const LETTERS = 120;
const NOISE = /^(import |from |\/\/|\/?\*|#)/;

const files = execSync('git ls-files --cached --others --exclude-standard', { encoding: 'utf8' }).split('\n').filter((file) => /\.(ts|mjs|py)$/.test(file) && existsSync(file));
const seen = new Map();
for (const file of files) {
  const lines = readFileSync(file, 'utf8').split('\n').map((text, index) => ({ text: text.trim(), at: index + 1 })).filter(({ text }) => text.length > 3 && !NOISE.test(text));
  for (let first = 0; first + LINES <= lines.length; first += 1) {
    const block = lines.slice(first, first + LINES).map(({ text }) => text).join('\n');
    if (block.length < LETTERS) continue;
    const places = seen.get(block) ?? new Map();
    if (!places.has(file)) places.set(file, lines[first].at);
    seen.set(block, places);
  }
}

const copies = new Map();
for (const places of seen.values()) {
  if (places.size < 2) continue;
  const names = [...places.keys()].join(' = ');
  const known = copies.get(names) ?? { lines: LINES - 1, at: [...places.values()].join(' and ') };
  known.lines += 1;
  copies.set(names, known);
}
for (const [names, { lines, at }] of [...copies].sort(([, a], [, b]) => b.lines - a.lines)) console.log(`${lines} lines: ${names}, from line ${at}`);
console.log(`${files.length} files, ${copies.size} copies`);
