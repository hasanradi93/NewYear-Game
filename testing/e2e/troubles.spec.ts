import type { Page } from '@playwright/test';
import { openLetter, pressPlay, skipToCard, startGame, waitForCard } from '../tools/journey.mjs';
import { expect, latest, test, type Visit } from './support';

const GAME = '2027/magical-wish/';

/** The browser itself reports every file that does not arrive. Everything else is still a problem. */
const forgive = (visit: Visit): void => {
  expect(visit.problems.filter((text) => !/Failed to load resource|could not start|NetworkError|ERR_FAILED|access control|Loading (failed|module)|request failed|due to/i.test(text))).toEqual([]);
  visit.problems.length = 0;
};
const share = (page: Page) => page.getByRole('button', { name: 'Send it to someone' }).click();

test('a lost connection keeps the ticket, and the game begins when it is back', async ({ page, visit }) => {
  let online = false;
  await page.route(/magical-wish-[\w-]+\.js/, async (route) => {
    // Two files carry this name: the wishes, which the letter needs, and the game itself, which is much larger.
    const response = await route.fetch();
    const isGame = (await response.body()).length > 10_000;
    return isGame && !online ? route.abort() : route.fulfill({ response });
  });
  await page.route((url) => url.pathname.endsWith('/magical-wish/'), (route) => (online || route.request().method() !== 'HEAD' ? route.continue() : route.abort()));
  await page.goto(`${GAME}?qa=1&quality=low`);
  await openLetter(page);
  await pressPlay(page);
  await expect(page.locator('.ticket__note')).toContainText('no connection');
  await expect(page.locator('.ticket')).toContainText('The Song of the Stars');
  online = true;
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.locator('.app')).toHaveAttribute('data-stage', /ticket|playing|welcome/);
  // A browser that remembers the failed download opens the page again. Then the letter is closed once more.
  await expect.poll(async () => {
    const stage = await page.locator('.app').getAttribute('data-stage');
    if (stage === 'welcome') await startGame(page);
    return stage;
  }, { timeout: 30_000 }).toBe('playing');
  forgive(visit);
});

test('on a slow line the seal comes first, and the music waits for it', async ({ page }) => {
  let release = (): void => undefined;
  const held = new Promise<void>((resolve) => { release = resolve; });
  const songs: string[] = [];
  page.on('request', (request) => { if (request.url().includes('.mp3')) songs.push(request.url()); });
  await page.route(/seal-[\w-]+\.webp/, async (route) => { await held; await route.continue(); });
  await page.goto(`${GAME}?qa=1&quality=low`, { waitUntil: 'commit' });
  await page.waitForSelector('.seal');
  await page.waitForTimeout(2500);
  expect(songs, 'music that was requested before the seal').toEqual([]);
  release();
  await expect.poll(() => songs.length).toBeGreaterThan(0);
});

test('the wish arrives even when the picture of the game does not', async ({ page, visit }) => {
  await page.route(/art[\w-]*\.webp/, (route) => route.abort());
  await page.goto(`${GAME}?qa=1&quality=low`);
  await skipToCard(page);
  await expect(page.locator('.wish [role="status"]').first()).not.toBeEmpty();
  forgive(visit);
});

test('whoever got a letter sends the next one in their own name', async ({ page }) => {
  await page.goto(`${GAME}?qa=1&quality=low#to=Mama&from=Karim`);
  await skipToCard(page);
  await share(page);
  await expect(page.getByLabel('To')).toHaveValue('');
  await expect(page.getByLabel('From')).toHaveValue('Mama');
  const own = await page.locator('.wish__picture').getAttribute('src');
  await page.getByLabel('To').fill('Lina');
  await page.waitForTimeout(900);
  expect(await page.locator('.wish__picture').getAttribute('src'), 'the received card stays as it is').toBe(own);
});

test('a second personal letter in the same tab carries the new names', async ({ page }) => {
  await page.goto('2027/#to=Mama&from=Karim');
  await expect(page.locator('.welcome')).toContainText('Mama');
  await page.goto('2027/#to=Sara&from=Ali');
  await expect(page.locator('.welcome')).toContainText('Sara');
});

test('the sound button stays from the letter to the card and remembers', async ({ page }) => {
  await page.goto(`${GAME}?qa=1&quality=low`);
  const sound = page.getByRole('button', { name: 'Sound' });
  await expect(sound).toHaveAttribute('aria-pressed', 'true');
  await sound.click();
  await openLetter(page);
  await expect(sound).toHaveAttribute('aria-pressed', 'false');
  await pressPlay(page);
  await page.waitForSelector('.app[data-stage="playing"]');
  await page.getByRole('button', { name: 'Help' }).click();
  await page.getByRole('button', { name: 'Just show me my wish' }).click();
  await waitForCard(page);
  await expect(sound).toHaveAttribute('aria-pressed', 'false');
  await page.reload();
  await expect(sound).toHaveAttribute('aria-pressed', 'false');
});

test('another letter from the help note is another game', async ({ page, visit }) => {
  await page.goto(`${GAME}?qa=1&quality=low`);
  await startGame(page);
  let before = 'magical-wish';
  for (let round = 0; round < 3; round += 1) {
    await page.getByRole('button', { name: 'Help' }).click();
    await page.getByRole('button', { name: 'Open another letter' }).click();
    await pressPlay(page);
    await expect(page.locator('.app')).toHaveAttribute('data-stage', 'playing', { timeout: 30_000 });
    await expect.poll(() => latest(visit, 'plays', 'game')).not.toBe(before);
    before = latest(visit, 'plays', 'game') ?? '';
  }
});

test('after five messages the author says thank you instead of "try again"', async ({ page }) => {
  await page.goto(`${GAME}?qa=1&quality=low`);
  await skipToCard(page);
  for (let count = 0; count < 6; count += 1) {
    await page.getByRole('button', { name: /some love/ }).click();
    await page.getByLabel(/Message for/).fill(`Hello ${count}`);
    await page.getByRole('button', { name: 'Send message' }).click();
    // The letter closes by itself when it has arrived. The thank-you note alone could still be the one of the message before.
    if (count < 5) await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByText(count < 5 ? /says thank you/ : /all for today/)).toBeVisible();
  }
});
