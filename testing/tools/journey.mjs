// The steps every visitor takes. Shared by quick scripts and by the browser tests.

/** An old ticket fades away while the next one arrives. Only the new one counts. */
const PLAY = '.view:not(.view--leaving) .ticket__play';

/** Press something that keeps moving, such as the floating envelope. */
export async function press(page, selector) {
  await page.waitForSelector(selector);
  await page.locator(selector).first().click({ force: true });
}

/** Break the seal. The letter first flies in, and nobody taps it before it has arrived. */
export async function openLetter(page) {
  await page.waitForSelector('.seal');
  await page.waitForTimeout(1300);
  await press(page, '.seal');
  await page.waitForSelector(PLAY);
  await page.waitForTimeout(600);
}

/** Press Play. The ticket first flies in, which takes long on a slow computer, so press again until this ticket has noticed. */
export async function pressPlay(page) {
  const button = await page.waitForSelector(PLAY);
  await button.evaluate((play) => play.addEventListener('click', () => { play.dataset.pressed = 'yes'; }));
  for (let tries = 0; tries < 30; tries += 1) {
    await button.click({ force: true, timeout: 2000 }).catch(() => undefined);
    if (await button.evaluate((play) => play.dataset.pressed === 'yes' || !play.isConnected)) return;
    await page.waitForTimeout(300);
  }
}

/** Break the seal and press Play. Resolves when the game is running. */
export async function startGame(page) {
  await openLetter(page);
  await pressPlay(page);
  await page.waitForSelector('.app[data-stage="playing"]', { timeout: 30000 });
}

/** Resolves when the greeting card is on the screen, with its picture. */
export async function waitForCard(page) {
  await page.waitForSelector('.app[data-stage="wish"] .wish__picture[src^="blob:"]', { timeout: 30000 });
}

/** The short way to the card, as offered by the help note. */
export async function skipToCard(page) {
  await startGame(page);
  await press(page, '.hud button[aria-label="Help"]');
  await page.getByRole('button', { name: 'Just show me my wish' }).click();
  await waitForCard(page);
}
