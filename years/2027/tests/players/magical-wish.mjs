// Plays "The Song of the Stars" the way a person does: one finger, from star to star.
import { takeHand } from '../../../../testing/tools/finger.mjs';

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export const inspect = (page) => page.evaluate(() => window.__game?.inspect() ?? null);

/**
 * Plays the game to the end with real input. Resolves when the wish appears.
 * `watch(state)` is called before every star and may take pictures. `pace` is the time from star to star.
 */
export async function play(page, { watch = async () => undefined, pace = 260 } = {}) {
  const hand = await takeHand(page);
  const steps = Math.max(2, Math.round(pace / 32));
  let place = null;
  const deadline = Date.now() + 170_000;
  while (Date.now() < deadline) {
    const state = await inspect(page);
    await watch(state);
    if (!state || state.phase === 'done') break;
    if (!state.target) {
      if (place) await hand.up();
      place = null;
      await wait(80);
      continue;
    }
    const { x, y } = state.target;
    if (!place) await hand.down({ x, y });
    else {
      // A slightly bowed way, like a real finger.
      const from = place;
      for (let i = 1; i <= steps; i += 1) {
        const t = i / steps;
        const bow = Math.sin(t * Math.PI) * 9;
        await hand.move({ x: from.x + (x - from.x) * t + bow, y: from.y + (y - from.y) * t - bow });
        await wait(pace / steps);
      }
    }
    place = { x, y };
    // The second picture is played with single taps instead of one long line.
    if (state.picture === 1) {
      await hand.up();
      place = null;
      await wait(pace);
    }
  }
  if (place) await hand.up().catch(() => undefined);
  await page.waitForSelector('.wish', { timeout: 25_000 });
}
