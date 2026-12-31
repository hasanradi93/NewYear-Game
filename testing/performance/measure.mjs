// How does a game feel on a cheap phone? Slows the processor down and watches the journey up to ten seconds of play.
//   node testing/performance/measure.mjs [slug ...] [--slow=4] [--net] [--seconds=10]
// --net also slows the connection to a weak 4G (4 Mbit/s, 120 ms). Measure a finished build, and only on a quiet computer.
import { open, openLetter, press } from '../tools/browser.mjs';

const GAMES = ['winter-road-trip', 'hidden-under-snow', 'find-missing-year', 'secret-winter-box', 'magical-wish'];
const options = Object.fromEntries(process.argv.slice(2).filter((word) => word.startsWith('--')).map((word) => word.slice(2).split('=')));
const wanted = process.argv.slice(2).filter((word) => !word.startsWith('--'));
const slow = Number(options.slow ?? 4);
const seconds = Number(options.seconds ?? 10);

/** Runs inside the page: remembers every frame and every task that blocks the page for more than 50 ms. */
function watch() {
  const stage = () => document.querySelector('.app')?.dataset.stage ?? 'loading';
  window.__felt = { tasks: [], frames: [], letter: 0 };
  new PerformanceObserver((list) => {
    for (const task of list.getEntries()) window.__felt.tasks.push({ stage: stage(), at: Math.round(task.startTime), ms: Math.round(task.duration) });
  }).observe({ type: 'longtask', buffered: true });
  let last = performance.now();
  const tick = (now) => {
    window.__felt.frames.push({ stage: stage(), ms: now - last });
    // The letter is ready when its seal can be seen, not when the last file has arrived.
    if (!window.__felt.letter && document.querySelector('.seal__half')?.naturalWidth) window.__felt.letter = Math.round(now);
    last = now;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

const at = (sorted, share) => Math.round(sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * share))] ?? 0);

async function measure(slug) {
  let bytes = 0;
  const { page, problems, close } = await open(`2027/${slug}/?qa=1&seed=2027`, 'phone', {
    before: async (page) => {
      page.setDefaultTimeout(60_000);
      await page.addInitScript(watch);
      const devtools = await page.context().newCDPSession(page);
      await devtools.send('Network.enable');
      devtools.on('Network.loadingFinished', (request) => { bytes += request.encodedDataLength; });
      await devtools.send('Emulation.setCPUThrottlingRate', { rate: slow });
      if ('net' in options) await devtools.send('Network.emulateNetworkConditions', { offline: false, latency: 120, downloadThroughput: 500_000, uploadThroughput: 200_000 });
    },
  });
  try {
    await page.waitForFunction(() => window.__felt.letter > 0);
    const letter = await page.evaluate(() => window.__felt.letter);
    const forLetter = bytes;
    await openLetter(page);
    await press(page, '.ticket__play');
    const pressed = Date.now();
    await page.waitForSelector('.app[data-stage="playing"]');
    const wait = Date.now() - pressed;
    await page.waitForTimeout(seconds * 1000);
    const { tasks, frames } = await page.evaluate(() => window.__felt);
    const play = frames.filter((frame) => frame.stage === 'playing').slice(3).map((frame) => frame.ms).sort((a, b) => a - b);
    const stages = ['welcome', 'ticket', 'playing'].map((stage) => {
      const own = tasks.filter((task) => task.stage === stage).map((task) => task.ms).sort((a, b) => b - a);
      return `${stage} ${own.length} (${own.slice(0, 4).join(', ') || '-'} ms)`;
    });
    console.log(`${slug}\n  letter after ${letter} ms, ${Math.round(forLetter / 1024)} KB; everything ${Math.round(bytes / 1024)} KB; Play waited ${wait} ms`);
    console.log(`  frames while playing: middle ${at(play, 0.5)} ms, slow ones ${at(play, 0.95)} ms, slowest ${at(play, 1)} ms, ${Math.round(play.length / seconds)} per second`);
    console.log(`  tasks over 50 ms: ${stages.join(' | ')}`);
    if (problems.length > 0) console.log('  problems:', problems.slice(0, 3));
  } finally {
    await close();
  }
}

for (const slug of wanted.length > 0 ? wanted : GAMES) await measure(slug);
