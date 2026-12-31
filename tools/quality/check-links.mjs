// Every link between our own documents leads somewhere, also after files have moved. Usage: npm run check:links
import { execSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { posix } from 'node:path';

const documents = execSync('git ls-files --cached --others --exclude-standard "*.md"', { encoding: 'utf8' }).split('\n').filter((file) => file !== '' && existsSync(file));

/** The name GitHub gives to a heading, for links such as BACKEND.md#records. */
const anchorOf = (heading) => heading.trim().toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, '').replace(/\s/g, '-');
const anchorsIn = (file) => new Set([...readFileSync(file, 'utf8').matchAll(/^#+\s+(.+)$/gm)].map(([, heading]) => anchorOf(heading)));

let links = 0;
const broken = [];
for (const file of documents) {
  const text = readFileSync(file, 'utf8').replace(/```[\s\S]*?```/g, '');
  for (const [, target, anchor] of text.matchAll(/\]\((?!https?:|mailto:)([^)#\s]*)(?:#([^)\s]*))?\)/g)) {
    links += 1;
    const address = target === '' ? file : posix.normalize(posix.join(posix.dirname(file), target));
    if (!existsSync(address)) broken.push(`${file}: ${target} does not exist`);
    else if (anchor && address.endsWith('.md') && !anchorsIn(address).has(anchor)) broken.push(`${file}: ${target} has no heading "${anchor}"`);
  }
}
for (const line of broken) console.error(line);
console.log(`${links} links in ${documents.length} documents, ${broken.length} broken`);
process.exit(broken.length > 0 ? 1 : 0);
