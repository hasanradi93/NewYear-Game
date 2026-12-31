// Builds a story in all formats. Needs ffmpeg, Chrome and the development server.
//
//   npm run dev                                                        (in another window)
//   node years/2027/marketing/making/record-games.mjs <story>          (once, or after a game has changed)
//   node years/2027/marketing/making/make-clip.mjs <story>             -> mp4, gif and png in years/2027/marketing/ready-to-share/
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';

/** The names of the finished files, in the order in which the stories are posted. */
const FILES = { letter: 'happy-new-year-2027', thieves: 'happy-new-year-2027-story-2', names: 'happy-new-year-2027-story-3' };
const story = process.argv[2] ?? 'letter';
if (!(story in FILES)) throw new Error(`Unknown story "${story}". Choose one of these: ${Object.keys(FILES).join(', ')}`);

const PAGE = `http://127.0.0.1:5270/NewYear-Game/years/2027/marketing/clip/index.html?story=${story}`;
const FOLDER = 'years/2027/marketing/ready-to-share';
const NAME = `${FOLDER}/${FILES[story]}`;
const RATE = 30;
/** Never more than this many bits per second, so 15 seconds stay below 16 MB. WhatsApp on a computer refuses bigger videos. */
const MOST = '7500k';
/** Small enough to send in a chat: about 12 MB. */
const GIF = { width: 432, rate: 10, colours: 192 };

const work = mkdtempSync(join(tmpdir(), 'newyear-clip-'));
const wav = join(work, 'sound.wav');
mkdirSync(FOLDER, { recursive: true });

function ffmpeg(args) {
  const { status, stderr } = spawnSync('ffmpeg', ['-nostdin', '-y', '-hide_banner', '-loglevel', 'error', ...args], { encoding: 'utf8' });
  if (status !== 0) throw new Error(stderr);
}

/** Every picture is drawn for its exact moment and handed straight to the video encoder. */
async function film(page, seconds) {
  const encoder = spawn('ffmpeg', [
    '-y', '-hide_banner', '-loglevel', 'error',
    '-f', 'image2pipe', '-framerate', String(RATE), '-c:v', 'mjpeg', '-i', '-', '-i', wav,
    '-vf', 'scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-maxrate', MOST, '-bufsize', MOST, '-profile:v', 'high', '-level', '4.1',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
    '-af', 'alimiter=limit=0.84:level=false', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000',
    '-t', String(seconds), '-movflags', '+faststart', `${NAME}.mp4`,
  ], { stdio: ['pipe', 'inherit', 'inherit'] });
  const finished = once(encoder, 'close');
  const total = Math.round(seconds * RATE);
  for (let index = 0; index < total; index += 1) {
    const picture = await page.evaluate((t) => window.clip.frame(t), index / RATE);
    if (!encoder.stdin.write(Buffer.from(picture, 'base64'))) await once(encoder.stdin, 'drain');
    if (index % 90 === 0) console.log(`${Math.round((index / total) * 100)} %`);
  }
  encoder.stdin.end();
  const [code] = await finished;
  if (code !== 0) throw new Error('The video could not be saved');
}

// Painted without the graphics card: on a busy computer the card can lose a picture, and the story gets a black moment.
const browser = await chromium.launch({ channel: 'chrome', args: ['--ignore-gpu-blocklist', '--disable-accelerated-2d-canvas'] });
try {
  const page = await browser.newPage({ viewport: { width: 540, height: 960 } });
  await page.goto(PAGE, { timeout: 90_000 });
  await page.waitForFunction(() => window.clip, null, { timeout: 60_000 });
  const { seconds, poster } = await page.evaluate(() => ({ seconds: window.clip.seconds, poster: window.clip.poster }));
  writeFileSync(wav, Buffer.from(await page.evaluate(() => window.clip.sound()), 'base64'));
  writeFileSync(`${NAME}.png`, Buffer.from(await page.evaluate((t) => window.clip.picture(t), poster), 'base64'));
  await film(page, seconds);
} finally {
  await browser.close();
}

const small = `fps=${GIF.rate},scale=${GIF.width}:-2:flags=lanczos`;
ffmpeg(['-i', `${NAME}.mp4`, '-filter_complex', `${small},split[a][b];[a]palettegen=max_colors=${GIF.colours}:stats_mode=full[p];[b][p]paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle`, '-loop', '0', `${NAME}.gif`]);
rmSync(work, { recursive: true });
for (const kind of ['mp4', 'gif', 'png']) console.log(`${NAME}.${kind}  ${(statSync(`${NAME}.${kind}`).size / 1e6).toFixed(1)} MB`);
