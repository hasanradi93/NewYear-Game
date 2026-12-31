// Runs after the build and before publishing. GitHub Pages replaces the whole website at once, but somebody may be playing,
// and browsers keep a page for ten minutes. So the files of earlier versions are copied from the live website into the build.
// Usage: node tools/publishing/keep-older-files.ts dist
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { siteUrl } from '../../shared/configuration/brand.ts';
import { planFiles, type FileList } from './older-files.ts';

const LIST = 'older-files.json';
const assets = join(process.argv[2] ?? 'dist', 'assets');
const live = (name: string): Promise<Response> => fetch(`${siteUrl}assets/${name}`, { signal: AbortSignal.timeout(30_000) });

/** The list of the live website. The very first time there is none, and then a list beside this script helps out. */
async function readLiveList(): Promise<FileList> {
  const answer = await live(`${LIST}?${Date.now()}`);
  if (answer.ok) return (await answer.json()) as FileList;
  const first = await readFile(new URL('./first-list.json', import.meta.url), 'utf8').catch(() => '{"newest":[],"older":{}}');
  return JSON.parse(first) as FileList;
}

const built = (await readdir(assets)).filter((name) => name !== LIST);
const list = planFiles(await readLiveList(), built, Date.now());
const older = { ...list.older };
await Promise.all(
  Object.keys(older).map(async (name) => {
    const answer = await live(name).catch(() => null);
    if (answer?.ok) return writeFile(join(assets, name), Buffer.from(await answer.arrayBuffer()));
    // A lost old file must never stop a new version.
    console.warn(`${name} is no longer on the website`);
    delete older[name];
  }),
);
await writeFile(join(assets, LIST), JSON.stringify({ newest: list.newest, older }));
console.log(`${built.length} new files, ${Object.keys(older).length} files of earlier versions kept`);
