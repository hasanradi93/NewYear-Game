// Gets a new computer ready for this project and says in plain words what is still missing. Safe to run again at any time.
//   npm run setup                     looks at everything, writes .env.local when it is not there yet
//   npm run setup -- --look           looks only, changes nothing
//   npm run setup -- --key-file=x     writes the web key into the file x instead of .env.local, to try the script
// It needs nothing but Node. Keys, passwords and personal addresses are never printed.
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const [major = 0, minor = 0] = process.versions.node.split('.').map(Number);
if (major < 22 || (major === 22 && minor < 18)) {
  console.error(`This computer has Node ${process.versions.node}. Please install Node 24 (https://nodejs.org), then run this again.`);
  process.exit(1);
}
const { brand, siteUrl } = await import('../../shared/configuration/brand.ts');
const { backend } = await import('../../shared/configuration/backend.ts');

const look = process.argv.includes('--look');
const other = process.argv.find((word) => word.startsWith('--key-file='))?.slice('--key-file='.length);
const KEY_FILE = other ?? '.env.local';
const KEY_NAME = 'VITE_FIREBASE_WEB_KEY';
const KEY = /AIza[\w-]{35}/;

/** The answer of a program, or null when it is not installed or not happy. */
function ask(command) {
  const { status, stdout, stderr } = spawnSync(command, { shell: true, encoding: 'utf8', timeout: 60_000 });
  return status === 0 ? `${stdout}${stderr}`.trim() : null;
}
/** Being signed in is not enough. It must be the account that owns the website. */
const OWNER = new URL(brand.hosting.pages.origin).host.split('.')[0];
const number = (text) => /\d+(\.\d+)*/.exec(text ?? '')?.[0] ?? '';

// ---- The web key -------------------------------------------------------------------------------------------------------------------

/** Every visitor of the dashboard page receives this key, so it can be read from there. It opens nothing by itself. */
async function keyFromWebsite() {
  const text = async (address) => {
    const answer = await fetch(address, { signal: AbortSignal.timeout(20_000) });
    return answer.ok ? answer.text() : '';
  };
  const page = await text(`${siteUrl}admin/`);
  const waiting = [...page.matchAll(/assets\/[\w.-]+\.js/g)].map(([name]) => name);
  const seen = new Set();
  while (waiting.length > 0 && seen.size < 60) {
    const name = waiting.shift();
    if (seen.has(name)) continue;
    seen.add(name);
    const code = await text(siteUrl + name);
    const key = KEY.exec(code)?.[0];
    if (key) return key;
    for (const [, next] of code.matchAll(/["'`]\.?\/?(?:assets\/)?([\w.-]+-[\w-]{8}\.js)["'`]/g)) waiting.push(`assets/${next}`);
  }
  return null;
}

/** The second way: the official Firebase tool, signed in with the owner's account. */
const keyFromFirebase = () => KEY.exec(ask(`${firebase} apps:sdkconfig WEB ${backend.appId} --project ${backend.projectId}`) ?? '')?.[0] ?? null;

async function webKey() {
  if (!other && existsSync(KEY_FILE) && readFileSync(KEY_FILE, 'utf8').includes(`${KEY_NAME}=`)) return 'is here already';
  if (look) return 'is missing. Run "npm run setup" without --look';
  const fromWebsite = await keyFromWebsite().catch(() => null);
  const key = fromWebsite ?? keyFromFirebase();
  if (!key) return `was not found, not on ${siteUrl} and not with the Firebase tool. Without it only the dashboard and the statistics of this computer stay silent`;
  writeFileSync(KEY_FILE, `${KEY_NAME}=${key}\n`);
  return `was stored in ${KEY_FILE}, taken from ${fromWebsite ? 'our own website' : 'the Firebase tool'}. It is not shown here and never committed`;
}

// ---- Who signs the commits ---------------------------------------------------------------------------------------------------------

/** Commits are public. They carry GitHub's no-reply address, as all commits before, never a private one. */
function signature() {
  const HIDDEN = /@users\.noreply\.github\.com$/;
  if (HIDDEN.test(ask('git config --get user.email') ?? '')) return 'uses the no-reply address of GitHub';
  // The owner's own commits, not those of robots such as Dependabot.
  const address = (ask(`git log --author="${brand.author}" --format=%ae`) ?? '').split('\n').find((line) => HIDDEN.test(line));
  if (look || !address) return 'would write a private address into public commits. Run "npm run setup" without --look';
  spawnSync('git', ['config', 'user.name', brand.author]);
  spawnSync('git', ['config', 'user.email', address]);
  return 'now uses the no-reply address of GitHub in this folder, like all commits before';
}

// ---- Programs ----------------------------------------------------------------------------------------------------------------------

const firebase = ask('firebase --version') ? 'firebase' : 'npx --yes firebase-tools@15.25.1';

function chrome() {
  const places = {
    win32: [process.env.ProgramFiles, process.env['ProgramFiles(x86)'], process.env.LOCALAPPDATA].map((folder) => join(folder ?? '', 'Google/Chrome/Application/chrome.exe')),
    darwin: ['/Applications/Google Chrome.app', join(homedir(), 'Applications/Google Chrome.app')],
  }[process.platform];
  return places ? places.some((place) => existsSync(place)) : ask('google-chrome --version') !== null;
}

function java() {
  const version = Number(number(ask('java -version')).split('.')[0]);
  return version >= 21 ? `Java ${version}` : null;
}

function blender() {
  const folder = 'tools/vendor/blender';
  const downloaded = existsSync(folder) && readdirSync(folder).some((name) => name.startsWith('blender-'));
  return downloaded || existsSync('/Applications/Blender.app') || ask('blender --version') !== null;
}

const install = (windows, mac) => (process.platform === 'darwin' ? mac : windows);
/** Name, whether it is there, what it is for, how to get it. The first three are needed for everything. */
const PROGRAMS = [
  ['Node', process.versions.node, 'runs everything', ''],
  ['git', number(ask('git --version')), 'saves and publishes', install('winget install Git.Git', 'xcode-select --install')],
  ['Packages', existsSync('node_modules/vite'), 'the parts of the website', 'npm ci'],
  ['GitHub sign-in', ask('gh api user --jq .login') === OWNER, `publishing, looking at the automatic tests, with the account ${OWNER}`, `${install('winget install GitHub.cli', 'brew install gh')}, then: gh auth login`],
  ['Google Chrome', chrome(), 'browser tests, songs, clip', 'https://www.google.com/chrome'],
  ['Firebase tool', firebase === 'firebase' && number(ask('firebase --version')), 'database rules, new year, emergency switch', 'npm install -g firebase-tools'],
  ['Firebase sign-in', (ask(`${firebase} projects:list`) ?? '').includes(backend.projectId), 'the same, with the owner\'s Google account', 'firebase login'],
  ['Java 21 or newer', java(), 'tests of the database rules and of the dashboard', install('winget install EclipseAdoptium.Temurin.25.JDK', 'brew install temurin')],
  ['ffmpeg', number(ask('ffmpeg -version')), 'songs and the clip', install('winget install Gyan.FFmpeg', 'brew install ffmpeg')],
  ['Blender', blender(), 'new pictures and 3D models only', process.platform === 'win32' ? 'node tools/downloads/fetch-vendor.mjs' : 'https://www.blender.org, version 4.5'],
];

console.log('\nNewYear-Game: is this computer ready?\n');
for (const [name, state, purpose, how] of PROGRAMS) {
  const version = typeof state === 'string' && /\d/.test(state) ? ` ${number(state)}` : '';
  console.log(state ? `  ok       ${name}${name.startsWith('Java') ? '' : version}` : `  missing  ${name.padEnd(17)} for ${purpose}. Get it: ${how}`);
}
console.log(`\n  The web key ${await webKey()}.`);
console.log(`  Git ${signature()}.`);
const missing = PROGRAMS.filter(([, state]) => !state).length;
console.log(missing === 0 ? '\nEverything is here. Next: npm run dev\n' : `\n${missing} missing. Games and tests of the code need only the first three. Next: npm run dev\n`);
