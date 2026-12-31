// Which files does a visitor load before the letter can be opened, and in which order? Something big and unimportant at the top of the
// list delays the letter. Looks at the published website.
//   node testing/performance/waterfall.mjs [path] [runs]
import { lightGame, year } from '../tools/edition.ts';

process.env.NYG_BASE ??= 'https://hasanradi93.github.io/NewYear-Game/';
const { open } = await import('../tools/browser.mjs');
const [path = `${year}/${lightGame.slug}/?qa=1&seed=5`, runs = '2'] = process.argv.slice(2);

for (let run = 0; run < Number(runs); run += 1) {
  const { page, close } = await open(path, 'phone', { before: (tab) => tab.setDefaultTimeout(60_000) });
  await page.waitForSelector('.seal');
  const { now, files } = await page.evaluate(() => ({
    now: Math.round(performance.now()),
    files: [...performance.getEntriesByType('navigation'), ...performance.getEntriesByType('resource')].map((entry) => ({
      name: entry.name.split('/').slice(-2).join('/').slice(0, 60),
      from: Math.round(entry.startTime),
      to: Math.round(entry.responseEnd),
      size: Math.round(entry.transferSize / 1024),
    })),
  }));
  console.log(`The letter is there after ${now} ms`);
  if (run === 0) for (const { name, from, to, size } of files) console.log(`${String(from).padStart(6)} to ${String(to).padStart(6)} ms ${String(size).padStart(5)} KB  ${name}`);
  await close();
}
