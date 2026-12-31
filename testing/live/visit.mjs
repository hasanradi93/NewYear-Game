// One real visit on the published website, marked as a test (?qa=1), including a reaction and a message.
// Usage: node testing/live/visit.mjs [game] [website]
import { existsSync } from 'node:fs';

const { lightGame, playerFile, year } = await import('../tools/edition.ts');
const [slug = lightGame.slug, site = 'https://hasanradi93.github.io/NewYear-Game/'] = process.argv.slice(2);
process.env.NYG_BASE = site;
const { open, press, startGame } = await import('../tools/browser.mjs');

const view = await open(`${year}/${slug}/?qa=1&seed=5#to=Sara&from=Ali`, 'phone', { live: true, permissions: ['clipboard-read', 'clipboard-write'] });
const { page } = view;
const answers = [];
page.on('response', (response) => new URL(response.url()).hostname === 'firestore.googleapis.com' && answers.push(response.status()));

try {
  await startGame(page);
  const player = playerFile(slug);
  const finished = existsSync(player) && !process.argv.includes('--taps');
  if (finished) await (await import(player.href)).play(page);
  else for (let tap = 0; tap < 3; tap += 1) await page.mouse.click(195, 400);

  await page.waitForSelector('.wish__title', { timeout: 60000 });
  await page.waitForTimeout(1500);
  await press(page, '.wish__tool:nth-child(2)');
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  await press(page, '.wish__more .text-button:last-child, .wish__more button:last-child');
  await page.waitForSelector('.face');
  await page.waitForTimeout(500);
  await press(page, '.face');
  await page.fill('textarea', 'Automatic test message, please ignore.');
  await page.fill('input[autocomplete="given-name"]', 'Test');
  await page.getByRole('button', { name: 'Send message' }).click();
  await page.waitForTimeout(3500);
  const visitor = await page.evaluate(() => Object.entries(localStorage).map(([key, value]) => `${key}: ${value}`.slice(0, 140)));
  console.log(JSON.stringify({ slug, copied, answers, visitor, problems: view.problems }, null, 2));
  await view.shot('live-visit');
} finally {
  await view.close();
}
