// How long after "Play" does a player hear the song of the game?
//   node testing/performance/music-start.mjs [slug ...] [--slow=4]
import { open, startGame } from '../tools/browser.mjs';

const slow = Number(process.argv.find((word) => word.startsWith('--slow='))?.slice(7) ?? 1);
const wanted = process.argv.slice(2).filter((word) => !word.startsWith('--'));
const slugs = wanted.length ? wanted : ['winter-road-trip', 'hidden-under-snow', 'find-missing-year', 'secret-winter-box', 'magical-wish'];

/** Runs inside the page: note when the game begins and when long sounds begin. */
const listen = () => {
  const times = { playing: 0, songs: [] };
  window.__music = times;
  setInterval(() => {
    if (!times.playing && document.querySelector('.app')?.dataset.stage === 'playing') times.playing = performance.now();
  }, 20);
  const start = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (...values) {
    if (!(this.context instanceof OfflineAudioContext) && (this.buffer?.duration ?? 0) > 20) times.songs.push(performance.now());
    return start.apply(this, values);
  };
};

for (const slug of slugs) {
  const { page, problems, close } = await open(`2027/${slug}/?qa=1&seed=4`, 'phone', { before: (tab) => tab.addInitScript(listen) });
  page.setDefaultTimeout(30_000);
  if (slow > 1) await (await page.context().newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: slow });
  await startGame(page);
  const heard = await page.waitForFunction(() => window.__music.playing && window.__music.songs.some((time) => time > window.__music.playing - 700), null, { timeout: 25_000 }).then(() => true, () => false);
  const { playing, songs } = await page.evaluate(() => window.__music);
  const seconds = (ms) => `${(ms / 1000).toFixed(1)} s`;
  console.log(`${slug}: letter music at ${songs[0] ? seconds(songs[0]) : 'never'}, game at ${seconds(playing)}, its song ${heard ? `${seconds(songs.at(-1) - playing)} later` : 'not within 25 s'}`, problems.length ? problems : '');
  await close();
}
