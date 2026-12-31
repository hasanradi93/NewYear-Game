// Plays the written songs once and saves them as small sound files. Needs `npm run dev` in another window, and ffmpeg.
//   npm run songs            only songs whose notes have changed
//   npm run songs -- --all   every song, after a change to the instruments
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, globSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { open } from '../../testing/tools/browser.mjs';

const BITRATE = '80k';
const all = process.argv.includes('--all');

/** Where a song file keeps its recordings, and the list that says which notes they were made from. */
const songs = globSync(['shared/audio/songs/*.ts', 'years/*/music/scores/*.ts']).map((file) => {
  const folder = join(dirname(file), '..', 'recordings');
  const name = basename(file, '.ts');
  return { file: file.replaceAll('\\', '/'), name, target: join(folder, `${name}.mp3`), list: join(folder, 'notes.json') };
});
for (const { target } of songs) {
  mkdirSync(dirname(target), { recursive: true });
  if (!existsSync(target)) writeFileSync(target, ''); // a new song cannot be opened before its file exists
}

const { page, close } = await open('privacy/', 'desktop');
page.setDefaultTimeout(120_000);
try {
  for (const { file, name, target, list } of songs) {
    const known = existsSync(list) ? JSON.parse(readFileSync(list, 'utf8')) : {};
    const notes = await page.evaluate(async (path) => {
      const module = await import(path);
      const { bpm, beats, tracks } = Object.values(module).find((value) => value?.tracks);
      return JSON.stringify([bpm, beats, tracks]);
    }, `/NewYear-Game/${file}`);
    const mark = createHash('sha256').update(notes).digest('hex').slice(0, 16);
    if (!all && known[name] === mark && statSync(target).size > 0) {
      console.log(`${name}: unchanged`);
      continue;
    }
    const wav = await page.evaluate(async (path) => {
      const audio = '/NewYear-Game/shared/audio';
      const [module, { renderSong }, { LAP_SECONDS }, { toWav }] = await Promise.all(
        [path, `${audio}/song-renderer.ts`, `${audio}/recording.ts`, `${audio}/wav.ts`].map((address) => import(address)),
      );
      const round = await renderSong(Object.values(module).find((value) => value?.tracks));
      const lap = Math.round(LAP_SECONDS * round.sampleRate);
      const file = new AudioBuffer({ numberOfChannels: 2, length: round.length + lap * 2, sampleRate: round.sampleRate });
      for (const side of [0, 1]) {
        const from = round.getChannelData(side);
        const to = file.getChannelData(side);
        to.set(from.subarray(from.length - lap));
        to.set(from, lap);
        to.set(from.subarray(0, lap), lap + from.length);
      }
      return toWav(file);
    }, `/NewYear-Game/${file}`);
    const encoded = spawnSync('ffmpeg', ['-nostdin', '-v', 'error', '-y', '-f', 'wav', '-i', 'pipe:0', '-c:a', 'libmp3lame', '-b:a', BITRATE,
      '-joint_stereo', '1', '-map_metadata', '-1', '-id3v2_version', '0', '-f', 'mp3', target], { input: Buffer.from(wav, 'base64') });
    if (encoded.status !== 0) throw new Error(`ffmpeg: ${encoded.stderr}`);
    writeFileSync(list, `${JSON.stringify(Object.fromEntries(Object.entries({ ...known, [name]: mark }).sort()), null, 2)}\n`);
    console.log(`${name}: ${Math.round(statSync(target).size / 1024)} KB`);
  }
} finally {
  await close();
}
