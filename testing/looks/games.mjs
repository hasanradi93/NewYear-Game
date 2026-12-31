// Plays games to the end on five screens and saves one picture strip for each. Look at them before you publish.
//   node testing/looks/games.mjs [slug ...] [--on=phone,small,landscape,tablet,desktop] [--idle]
// --idle touches nothing for twenty seconds: does the game show by itself what to do?
// Needs `npm run dev`. Pictures: testing/tmp/look-<slug>-<screen>.jpg. Another year: NYG_YEAR=2027.
import { open, startGame } from '../tools/browser.mjs';
import { playerFile, slugs, year } from '../tools/edition.ts';
import { waitForCard } from '../tools/journey.mjs';
import { sideBySide } from './pictures.mjs';

const words = process.argv.slice(2);
const wanted = words.filter((word) => !word.startsWith('--'));
const screens = (words.find((word) => word.startsWith('--on='))?.slice(5) ?? 'phone,small,landscape,tablet,desktop').split(',');
const idle = words.includes('--idle');
/** Moments worth a picture, in ms after the start. */
const MOMENTS = idle ? [500, 1500, 3000, 5000, 8000, 12_000, 16_000, 20_000] : [2500, 11_000, 22_000, 34_000, 48_000];

async function look(slug, screen, seed) {
  const { page, problems, close } = await open(`${year}/${slug}/?qa=1&seed=${seed}`, screen, { before: (tab) => tab.setDefaultTimeout(60_000) });
  const shots = [];
  const shoot = async () => shots.push(await page.screenshot({ type: 'jpeg', quality: 80, scale: 'css' }));
  let result = 'reached the wish';
  let seconds = 0;
  try {
    await startGame(page);
    const began = Date.now();
    let over = false;
    const { play } = await import(playerFile(slug).href);
    const playing = idle ? page.waitForTimeout(MOMENTS.at(-1) + 500) : play(page);
    playing.then(() => { over = true; }, () => { over = true; });
    for (const moment of MOMENTS) {
      while (!over && Date.now() - began < moment) await page.waitForTimeout(200);
      if (over) break;
      await shoot();
    }
    await playing;
    seconds = Math.round((Date.now() - began) / 1000);
    if (idle) result = 'watched';
    else {
      await waitForCard(page);
      await page.waitForTimeout(1800);
      await shoot();
    }
  } catch (error) {
    result = `FAILED: ${error.message.split('\n')[0]}`;
    await shoot().catch(() => undefined);
  }
  await close();
  if (shots.length > 0) await sideBySide(shots, `testing/tmp/look-${slug}-${screen}.jpg`);
  console.log(`${slug} on ${screen}: ${result}, ${seconds} s, ${problems.length > 0 ? problems.slice(0, 3).join(' | ') : 'no messages'}`);
}

for (const slug of wanted.length > 0 ? wanted : slugs) await Promise.all(screens.map((screen, index) => look(slug, screen, 11 + index)));
