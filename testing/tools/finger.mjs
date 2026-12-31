/**
 * A hand for the automatic players: { down, move, up } with points like { x, y }.
 * Chromium gets real touches when the device has a touch screen. Other browsers cannot be touched by a script, so they get
 * a mouse; the games listen to both in the same way.
 */
export async function takeHand(page) {
  const chromium = page.context().browser()?.browserType().name() === 'chromium';
  if (!chromium || !(await page.evaluate(() => navigator.maxTouchPoints > 0))) {
    return {
      down: ({ x, y }) => page.mouse.move(x, y).then(() => page.mouse.down()),
      move: ({ x, y }) => page.mouse.move(x, y),
      up: () => page.mouse.up(),
    };
  }
  const session = await page.context().newCDPSession(page);
  const send = (type, touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints });
  return {
    down: ({ x, y }) => send('touchStart', [{ x, y }]),
    move: ({ x, y }) => send('touchMove', [{ x, y }]),
    up: () => send('touchEnd', []),
  };
}
