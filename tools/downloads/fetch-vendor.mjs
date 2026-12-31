// Downloads the modelling tools again. They are big, so they are not part of the repository.
//   node tools/downloads/fetch-vendor.mjs          Blender 4.5 for Windows (about 380 MB to download, 1.2 GB on disk)
//   node tools/downloads/fetch-vendor.mjs --packs  also the free CC0 model packs
// On macOS or Linux, install Blender 4.5 yourself (https://www.blender.org). tools/modeling/render.sh finds it.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream, createWriteStream, existsSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

const VENDOR = 'tools/vendor';
const BLENDER = {
  url: 'https://download.blender.org/release/Blender4.5/blender-4.5.9-windows-x64.zip',
  sha256: '41da973b9bf95bb312cbeff4d1982feb13259b43c821686b9bafea4dfe5477cf',
};
const ANIMALS = 'https://raw.githubusercontent.com/trebeljahr/quaternius-showcase/HEAD';

async function download(url, file) {
  const answer = await fetch(url);
  if (!answer.ok || !answer.body) throw new Error(`${url} answered ${answer.status}`);
  await pipeline(Readable.fromWeb(answer.body), createWriteStream(file));
}

async function fingerprint(file) {
  const hash = createHash('sha256');
  await pipeline(createReadStream(file), hash);
  return hash.digest('hex');
}

/** Download a zip into its own new folder, check it if a fingerprint is known, and unpack it. */
async function unpack(name, { url, sha256 }) {
  const folder = join(VENDOR, name);
  if (existsSync(folder)) return console.log(`${name}: already here`);
  mkdirSync(folder, { recursive: true });
  const archive = join(folder, 'download.zip');
  console.log(`${name}: downloading`);
  await download(url, archive);
  if (sha256 && (await fingerprint(archive)) !== sha256) {
    rmSync(folder, { recursive: true });
    throw new Error(`${name}: the file is not the expected one and was deleted`);
  }
  execFileSync('tar', ['-xf', 'download.zip'], { cwd: folder });
  rmSync(archive);
  console.log(`${name}: ready`);
}

if (process.platform === 'win32') await unpack('blender', BLENDER);
else console.log('blender: please install version 4.5 from https://www.blender.org, the render script finds it');

if (process.argv.includes('--packs')) {
  await unpack('kenney-holiday-kit', { url: 'https://opengameart.org/sites/default/files/kenney_holiday-kit.zip' });
  const city = join(VENDOR, 'kaykit-city-builder-bits', 'repo');
  if (!existsSync(city)) execFileSync('git', ['clone', '-q', '--depth', '1', 'https://github.com/KayKit-Game-Assets/KayKit-City-Builder-Bits-1.0.git', city]);
  const animals = join(VENDOR, 'quaternius-animals');
  mkdirSync(animals, { recursive: true });
  for (const name of ['Fox', 'Husky', 'Deer', 'Stag']) await download(`${ANIMALS}/public/glb/animals_pack/${name}.glb`, join(animals, `${name}.glb`));
  await download(`${ANIMALS}/LICENSES.md`, join(animals, 'LICENSES.md'));
  console.log('packs: ready');
}
