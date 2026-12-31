// Films short scenes of the real games for the clip, one picture at a time, so they are smooth on every computer.
//
//   npm run dev                                          (in another window)
//   node marketing/2027/making/record-games.mjs [slug ...]      -> marketing/2027/clip/frames/<slug>/000.jpg ...
//
// The clock of the page stands still between two pictures. The automatic players of testing/players/ do the playing.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { startGame } from '../../../testing/tools/journey.mjs';

const RATE = 30;
/** Pictures per scene: two beats of the clip, and a little more for the moment the next photo lands. */
const FRAMES = 46;
/** The window inside a photo of the clip (see cards.ts). */
const SIZE = { width: 828, height: 598 };
/** Which moment shows the game best, in seconds after its start. */
const SCENES = {
  'winter-road-trip': { seed: 5, from: 12 },
  'hidden-under-snow': { seed: 5, from: 9 },
  'find-missing-year': { seed: 5, from: 9 },
  'secret-winter-box': { seed: 5, from: 12 },
  'magical-wish': { seed: 5, from: 14 },
};

const site = process.env.NYG_SITE ?? 'http://127.0.0.1:5270/NewYear-Game/';
const wanted = process.argv.slice(2);

async function film(browser, slug, { seed, from }) {
  const { play } = await import(`../../../testing/players/${slug}.mjs`);
  const context = await browser.newContext({ viewport: SIZE, hasTouch: true, bypassCSP: true });
  const page = await context.newPage();
  await page.route('https://firestore.googleapis.com/**', (route) => route.fulfill({ status: 200, body: '{}' }));
  await page.clock.install();
  await page.goto(`${site}2027/${slug}/?qa=1&seed=${seed}&quality=high`);
  await startGame(page);
  await page.addStyleTag({ content: '.hud, .studio { visibility: hidden !important; }' });
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 50));
  // The player goes on in the background. It may stop with an error when the page is closed at the end.
  const playing = play(page).catch(() => undefined);
  const step = 1000 / RATE;
  for (let index = 0; index < from * RATE; index += 1) await page.clock.runFor(step);
  const folder = `marketing/2027/clip/frames/${slug}`;
  rmSync(folder, { recursive: true, force: true });
  mkdirSync(folder, { recursive: true });
  for (let index = 0; index < FRAMES; index += 1) {
    await page.clock.runFor(step);
    writeFileSync(`${folder}/${String(index).padStart(3, '0')}.jpg`, await page.screenshot({ type: 'jpeg', quality: 93 }));
  }
  await context.close();
  await playing;
  console.log(`${slug}: ${FRAMES} pictures`);
}

const browser = await chromium.launch({ channel: process.env.CI ? undefined : 'chrome' });
try {
  for (const [slug, scene] of Object.entries(SCENES)) {
    if (wanted.length === 0 || wanted.includes(slug)) await film(browser, slug, scene);
  }
} finally {
  await browser.close();
}
