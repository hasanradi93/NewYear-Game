// Plays "The Secret Winter Box" the way a person does: look where the light stops, tap that tile, watch, tap again.
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export const inspect = (page) => page.evaluate(() => window.__game?.inspect() ?? null);

/** A finger on touch screens, a mouse everywhere else. Both send real input events. */
const tap = (page, { x, y }) => page.touchscreen.tap(x, y).catch(() => page.mouse.click(x, y));

/**
 * Plays the game to the end with real taps. Resolves with the last state when the wish appears.
 * `watch(state)` is called about eight times a second and may take pictures.
 * `pause` is the time in milliseconds a player thinks before the next tap.
 */
export async function play(page, { watch = async () => undefined, pause = 700 } = {}) {
  const deadline = Date.now() + 150_000;
  let taps = 0;
  let next = 0;
  let last = null;
  while (Date.now() < deadline) {
    if (await page.locator('.wish').count()) return { ...last, taps };
    const state = await inspect(page);
    if (state) {
      last = state;
      await watch({ ...state, taps });
      if (state.target && Date.now() > next) {
        await tap(page, state.target);
        taps += 1;
        next = Date.now() + pause;
      }
    }
    await wait(120);
  }
  throw new Error('The light never reached the gift');
}
