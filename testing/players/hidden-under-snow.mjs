// Plays "Wake the Snowman" the way a person does: rubs the snow away with one finger until everything is found.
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

/** One zigzag over a round place, from its upper to its lower edge. */
export async function rub(hand, { x, y }, radius, seconds = 0.9) {
  const steps = Math.round(seconds * 40);
  const at = (t) => ({ x: x + Math.sin(t * Math.PI * 3.5) * radius, y: y + (t * 1.7 - 0.85) * radius });
  await hand.down(at(0));
  for (let i = 1; i <= steps; i += 1) {
    await hand.move(at(i / steps));
    await wait(18);
  }
  await hand.up();
}

/**
 * Plays the game to the end with real input. Resolves when the wish appears.
 * `watch(state)` is called before every stroke and may take pictures. `pause` is the time to look around, in ms.
 */
export async function play(page, { watch = async () => undefined, pause = 250 } = {}) {
  const hand = await takeHand(page);
  const deadline = Date.now() + 150_000;
  while (Date.now() < deadline) {
    const state = await inspect(page);
    await watch(state);
    if (!state || state.phase === 'done') return;
    if (state.target) await rub(hand, state.target, state.target.radius);
    await wait(pause);
  }
  throw new Error('The snowman is still asleep');
}
