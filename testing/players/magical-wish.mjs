// Plays "The Song of the Stars" the way a person does: one finger, from star to star.
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** A finger on touch screens, a mouse everywhere else. Both send real input events. */
async function takeHand(page) {
  const touch = await page.evaluate(() => navigator.maxTouchPoints > 0);
  if (!touch) {
    return {
      down: async ({ x, y }) => { await page.mouse.move(x, y); await page.mouse.down(); },
      move: ({ x, y }) => page.mouse.move(x, y),
      up: () => page.mouse.up(),
    };
  }
  const session = await page.context().newCDPSession(page);
  const send = (type, points) => session.send('Input.dispatchTouchEvent', { type, touchPoints: points });
  return {
    down: ({ x, y }) => send('touchStart', [{ x, y }]),
    move: ({ x, y }) => send('touchMove', [{ x, y }]),
    up: () => send('touchEnd', []),
  };
}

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
