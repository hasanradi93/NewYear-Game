// Plays "Who Hid the New Year?" the way a person does: drag to look around, tap what looks like a number.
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

/** Drag the village sideways by `dx` pixels, with a short rest at the end so that it does not roll on. */
export async function drag(hand, view, dx, y = view.height * 0.55) {
  const reach = Math.sign(dx) * Math.min(Math.abs(dx), view.width * 0.7);
  const from = view.width / 2 - reach / 2;
  await hand.down({ x: from, y });
  for (let i = 1; i <= 8; i += 1) {
    await hand.move({ x: from + (reach * i) / 8, y: y + Math.sin(i) * 2 });
    await wait(16);
  }
  await wait(110);
  await hand.move({ x: from + reach, y });
  await hand.up();
  await wait(60);
}

export async function tap(hand, { x, y }) {
  await hand.down({ x, y });
  await wait(60);
  await hand.up();
}

export { takeHand };

/**
 * Plays the game to the end with real input. Resolves when the wish appears.
 * `watch(state, moment)` is called when a number is on the screen ('seen'), after the tap ('tapped') and when midnight begins ('finale').
 */
export async function play(page, { watch = async () => undefined, pace = 200 } = {}) {
  const hand = await takeHand(page);
  const view = page.viewportSize();
  const deadline = Date.now() + 160_000;
  while (Date.now() < deadline) {
    const state = await inspect(page);
    if (!state || state.phase === 'finale' || state.phase === 'done') {
      await watch(state, 'finale');
      break;
    }
    const { target } = state;
    if (!target) {
      await wait(100);
      continue;
    }
    if (!target.visible) {
      await drag(hand, view, view.width / 2 - target.x);
      continue;
    }
    await wait(pace);
    const now = (await inspect(page))?.target;
    // The view may still roll a little, and then the place is old.
    if (!now?.visible || Math.hypot(now.x - target.x, now.y - target.y) > 6) continue;
    await watch(state, 'seen');
    await tap(hand, now);
    await wait(120);
    await watch(state, 'tapped');
  }
  await page.waitForSelector('.wish', { timeout: 25_000 });
}
