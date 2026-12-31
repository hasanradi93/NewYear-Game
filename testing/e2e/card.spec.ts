import { siteUrl } from '../../shared/configuration/brand';
import { skipToCard } from '../tools/journey.mjs';
import { addressOf, expect, latest, test } from './support';

const CARD = '2027/magical-wish/?qa=1&quality=low';

test('the wish can be copied', async ({ page, context, browserName, visit }) => {
  if (browserName === 'chromium') await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto(CARD);
  await skipToCard(page);
  const wish = await page.locator('.wish [role="status"]').first().textContent();
  await page.getByRole('button', { name: 'Copy wish' }).click();
  await expect(page.getByText('Wish copied')).toBeVisible();
  if (browserName === 'chromium') {
    const text = await page.evaluate(() => navigator.clipboard.readText());
    expect(text).toContain(wish);
    expect(text).toContain(`${siteUrl}2027/`);
  }
  await expect.poll(() => latest(visit, 'plays', 'log')).toContain('copy-wish');
});

test('the card can be saved as a picture', async ({ page, isMobile, browserName }) => {
  test.skip(isMobile && browserName === 'webkit', 'iPhones open their own share window instead');
  await page.goto(CARD);
  await skipToCard(page);
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save picture' }).click()]);
  expect(download.suggestedFilename()).toBe('new-year-2027-wish.jpg');
  const size = await page.locator('.wish__picture').evaluate((image: HTMLImageElement) => [image.naturalWidth, image.naturalHeight]);
  expect(size).toEqual([1080, 1350]);
});

test('names change the card and the links', async ({ page }) => {
  await page.goto(CARD);
  await skipToCard(page);
  const first = await page.locator('.wish__picture').getAttribute('src');
  await page.getByRole('button', { name: 'Send it to someone' }).click();
  await page.getByLabel('To').fill('Mama');
  await page.getByLabel('From').fill('Karim');
  await expect.poll(() => page.locator('.wish__picture').getAttribute('src')).not.toBe(first);
  const whatsapp = await addressOf(page, () => page.getByRole('button', { name: 'Send on WhatsApp' }).click());
  const message = new URL(whatsapp).searchParams.get('text') ?? '';
  expect(message).toContain('Mama');
  expect(message).toContain(`${siteUrl}2027/#to=Mama&from=Karim`);
});

test('one link opens a surprise and another opens the same game', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'only Chrome lets a test read the clipboard');
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto(CARD);
  await skipToCard(page);
  await page.getByRole('button', { name: 'Send it to someone' }).click();
  await page.getByRole('button', { name: 'Copy link to a surprise game' }).click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(`${siteUrl}2027/`);
  await page.getByRole('button', { name: 'Copy link to this game' }).click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(`${siteUrl}2027/magical-wish/`);
});

test('a reaction and a message reach the author', async ({ page, visit }) => {
  await page.goto(CARD);
  await skipToCard(page);
  await page.getByRole('button', { name: /some love/ }).click();
  await page.getByRole('button', { name: 'It touched me' }).click();
  await expect(page.getByText(/Thank you!/)).toBeVisible();
  expect(latest(visit, 'plays', 'reaction')).toBe('touched');
  await page.getByLabel(/Message for/).fill('  Thank you <b>so</b> much!  ');
  await page.getByLabel('Your name').fill('Lina');
  await page.getByRole('button', { name: 'Send message' }).click();
  await expect(page.getByText(/says thank you/)).toBeVisible();
  expect(latest(visit, 'comments', 'name')).toBe('Lina');
  expect(latest(visit, 'comments', 'text')).toBe('Thank you <b>so</b> much!');
});

test('a simple robot that fills in every field is ignored', async ({ page, visit }) => {
  await page.goto(CARD);
  await skipToCard(page);
  await page.getByRole('button', { name: /some love/ }).click();
  await page.locator('input[name="website"]').evaluate((field: HTMLInputElement) => { field.value = 'https://spam.example'; });
  await page.getByLabel(/Message for/).fill('Buy now');
  await page.getByRole('button', { name: 'Send message' }).click();
  await expect(page.getByText(/says thank you/)).toBeVisible();
  expect(latest(visit, 'comments', 'text')).toBeUndefined();
});
