// Prepares the backend for the platform. Safe to run again: it only adds what is missing.
//
//   firebase login                                                  (once, with the owner's account)
//   node backend/provision/provision.mjs --skip-sign-in             a new year, or a new game: nothing else changes
//   node backend/provision/provision.mjs --admin you@example.com    the first time, or another administrator (add --skip-sign-in)
//
// It switches on Google sign-in, allows only our website to use it, and stores the editions and the administrator.
// The administrator's address is stored in the database only, never in this public repository.
import { execSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { connect } from './firebase-cli.mjs';

const project = JSON.parse(readFileSync('.firebaserc', 'utf8')).projects.default;
const { brand } = await import(pathToFileURL('shared/configuration/brand.ts').href);
const flag = process.argv.indexOf('--admin');
const admin = flag > 0 ? process.argv[flag + 1]?.toLowerCase() : null;
const signIn = !process.argv.includes('--skip-sign-in');
const usable = admin ? /^[^@\s/]+@[^@\s/]+\.[a-z]+$/.test(admin) : flag < 0 && !signIn;
if (!usable) throw new Error('Usage: node backend/provision/provision.mjs --skip-sign-in, or with --admin you@example.com');

/** Google asks for a support address on its sign-in screen, so this file is temporary and stays outside the repository. */
function enableGoogleSignIn() {
  const folder = mkdtempSync(join(tmpdir(), 'newyear-auth-'));
  const config = join(folder, 'firebase.json');
  const googleSignIn = {
    oAuthBrandDisplayName: 'NewYear Game',
    supportEmail: admin,
    authorizedRedirectUris: [`https://${project}.firebaseapp.com/__/auth/handler`],
  };
  writeFileSync(config, JSON.stringify({ auth: { providers: { googleSignIn } } }));
  try {
    execSync(`firebase deploy --only auth --project ${project} --config "${config}"`, { stdio: 'inherit' });
  } finally {
    rmSync(folder, { recursive: true });
  }
}

const database = await connect(project);

if (signIn) enableGoogleSignIn();

const website = new URL(brand.hosting.pages.origin).host;
const custom = brand.hosting.customDomain.active ? [new URL(brand.hosting.customDomain.origin).host] : [];
const wanted = [`${project}.firebaseapp.com`, website, ...custom];
await database.setDomains(wanted);
console.log('Sign-in allowed from:', wanted.join(', '));

const webKey = await database.lockWebKey(wanted);
writeFileSync('.env.local', `VITE_FIREBASE_WEB_KEY=${webKey}\n`);
console.log('The web key works only on these websites. It was saved in .env.local, which is never committed.');
console.log('For the published site: cut -d= -f2 .env.local | gh secret set FIREBASE_WEB_KEY');

for (const year of readdirSync('years').filter((name) => /^20\d\d$/.test(name))) {
  const { manifest } = await import(pathToFileURL(`years/${year}/configuration/manifest.ts`).href);
  const games = manifest.games.map((game) => game.slug);
  const isNew = !(await database.exists(`editions/${year}`));
  await database.save(`editions/${year}`, { name: manifest.name, games, ...(isNew ? { open: true } : {}) });
  console.log(`Edition ${year}: ${games.length} games${isNew ? ', collecting is on' : ''}`);
}

if (admin) {
  await database.save(`admins/${admin}`, { role: 'owner' });
  console.log('Administrator stored. Everyone else is refused by the database rules.');
}
