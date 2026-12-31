// The steps every visitor takes. Shared by quick scripts and by the browser tests.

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
  await page.waitForSelector('.ticket__play');
  await page.waitForTimeout(600);
}

/** Break the seal and press Play. Resolves when the game is running. */
export async function startGame(page) {
  await openLetter(page);
  await press(page, '.ticket__play');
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
