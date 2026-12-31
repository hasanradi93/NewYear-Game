// Drives "Home Before Midnight" the way a person does: one finger stays on the picture and slides to the next star.
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** The drive takes 75 seconds. Without a graphics card, as on GitHub, the same drive is a slow-motion film. */
const PATIENCE_MS = process.env.CI ? 480_000 : 150_000;

/** A finger on touch screens, a mouse everywhere else. Both send real input events. */
async function takeHand(page) {
  if (!(await page.evaluate(() => navigator.maxTouchPoints > 0))) {
    return { down: ({ x, y }) => page.mouse.move(x, y).then(() => page.mouse.down()), move: ({ x, y }) => page.mouse.move(x, y), up: () => page.mouse.up() };
  }
  const session = await page.context().newCDPSession(page);
  const send = (type, points) => session.send('Input.dispatchTouchEvent', { type, touchPoints: points });
  return { down: ({ x, y }) => send('touchStart', [{ x, y }]), move: ({ x, y }) => send('touchMove', [{ x, y }]), up: () => send('touchEnd', []) };
}

export const inspect = (page) => page.evaluate(() => window.__game?.inspect() ?? null);

/**
 * Plays the game to the end with real input. Resolves with the last state when the wish appears.
 * `watch(state)` is called about ten times a second and may take pictures.
 */
export async function play(page, { watch = async () => undefined } = {}) {
  const hand = await takeHand(page);
  const { width, height } = page.viewportSize();
  await hand.down({ x: width / 2, y: height * 0.7 });
  const deadline = Date.now() + PATIENCE_MS;
  let last = null;
  while (Date.now() < deadline) {
    if (await page.locator('.wish').count()) {
      await hand.up();
      return last;
    }
    const state = await inspect(page);
    if (state) {
      last = state;
      await watch(state);
      if (state.phase === 'driving') await hand.move(state.target);
    }
    await wait(80);
  }
  throw new Error('The car never came home');
}
