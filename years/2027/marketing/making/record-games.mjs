// Films short scenes of the real games for the clip, one picture at a time, so they are smooth on every computer.
//
//   npm run dev                                          (in another window)
//   node years/2027/marketing/making/record-games.mjs [slug ...]      -> years/2027/marketing/clip/frames/<slug>/000.jpg ...
//   node years/2027/marketing/making/record-games.mjs --look [slug]   -> frames/<slug>-look.jpg, one picture per second to choose `from`
//
// The clock of the page stands still between two pictures. The automatic players of years/2027/tests/players/ do the playing.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
import sharp from 'sharp';
import { startGame } from '../../../../testing/tools/journey.mjs';

const RATE = 30;
/** Pictures per scene: two beats of the clip, and a little more for the moment the next photo lands. */
const FRAMES = 46;
/** The window inside a photo of the clip (see cards.ts). */
const SIZE = { width: 828, height: 598 };
/**
 * Which moment shows the game best, in seconds after its start. `zoom` comes closer to the point `at`,
 * given in parts of the width and the height.
 */
const SCENES = {
  'winter-road-trip': { seed: 5, from: 21.6 },
  'hidden-under-snow': { seed: 5, from: 13 },
  'find-missing-year': { seed: 5, from: 8, zoom: 1.35, at: [0.5, 0.6] },
  'secret-winter-box': { seed: 5, from: 12, zoom: 1.38, at: [0.5, 1] },
  'magical-wish': { seed: 5, from: 23.2 },
};

const site = process.env.NYG_SITE ?? 'http://127.0.0.1:5270/NewYear-Game/';
const wanted = process.argv.slice(2).filter((word) => !word.startsWith('--'));
const looking = process.argv.includes('--look');
/** Seconds of the game in the overview, and its columns. */
const LOOK = { seconds: 48, columns: 8, width: 250, height: 180 };

async function film(browser, slug, { seed, from, zoom = 1, at: [across, down] = [0.5, 0.5] }) {
  const { play } = await import(`../../tests/players/${slug}.mjs`);
  const context = await browser.newContext({ viewport: SIZE, deviceScaleFactor: zoom, hasTouch: true, bypassCSP: true });
  const page = await context.newPage();
  await page.route('https://firestore.googleapis.com/**', (route) => route.fulfill({ status: 200, body: '{}' }));
  await page.clock.install();
  await page.goto(`${site}2027/${slug}/?qa=1&seed=${seed}&quality=high`);
  await startGame(page);
  await page.addStyleTag({ content: '.hud, .studio { visibility: hidden !important; }' });
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1500));
  // The player goes on in the background. It may stop with an error when the page is closed at the end.
  const playing = play(page).catch(() => undefined);
  const step = 1000 / RATE;
  if (looking) return look(page, slug, step).finally(() => context.close());
  for (let index = 0; index < from * RATE; index += 1) await page.clock.runFor(step);
  const folder = `years/2027/marketing/clip/frames/${slug}`;
  rmSync(folder, { recursive: true, force: true });
  mkdirSync(folder, { recursive: true });
  const [width, height] = [SIZE.width / zoom, SIZE.height / zoom];
  const clip = { x: (SIZE.width - width) * across, y: (SIZE.height - height) * down, width, height };
  for (let index = 0; index < FRAMES; index += 1) {
    await page.clock.runFor(step);
    writeFileSync(`${folder}/${String(index).padStart(3, '0')}.jpg`, await page.screenshot({ type: 'jpeg', quality: 93, clip }));
  }
  await context.close();
  await playing;
  console.log(`${slug}: ${FRAMES} pictures`);
}

/** All seconds of a game on one sheet, from left to right. */
async function look(page, slug, step) {
  const { seconds, columns, width, height } = LOOK;
  const pictures = [];
  for (let second = 0; second < seconds; second += 1) {
    for (let index = 0; index < RATE; index += 1) await page.clock.runFor(step);
    const input = await sharp(await page.screenshot({ type: 'jpeg', quality: 80 })).resize(width, height).toBuffer();
    pictures.push({ input, left: (second % columns) * width, top: Math.floor(second / columns) * height });
  }
  mkdirSync('years/2027/marketing/clip/frames', { recursive: true });
  const sheet = sharp({ create: { width: columns * width, height: Math.ceil(seconds / columns) * height, channels: 3, background: '#000' } });
  await sheet.composite(pictures).jpeg({ quality: 82 }).toFile(`years/2027/marketing/clip/frames/${slug}-look.jpg`);
  console.log(`${slug}: overview is ready`);
}

const browser = await chromium.launch({ channel: process.env.CI ? undefined : 'chrome' });
try {
  for (const [slug, scene] of Object.entries(SCENES)) {
    if (wanted.length === 0 || wanted.includes(slug)) await film(browser, slug, scene);
  }
} finally {
  await browser.close();
}
