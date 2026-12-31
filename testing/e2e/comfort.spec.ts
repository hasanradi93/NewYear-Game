import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { press, skipToCard, startGame } from '../tools/journey.mjs';
import { expect, latest, test } from './support';

/** WCAG 2.1 A and AA rules, checked by axe. */
async function expectComfortable(page: Page, where: string): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(violations.map((entry) => `${entry.id}: ${entry.nodes[0]?.target.join(' ')} ${entry.nodes[0]?.failureSummary ?? ''}`), where).toEqual([]);
}

test('every step is accessible', async ({ page }) => {
  await page.goto('2027/magical-wish/?qa=1&quality=low');
  await page.waitForTimeout(1500);
  await expectComfortable(page, 'letter');
  await press(page, '.seal');
  await page.waitForSelector('.ticket__play');
  await page.waitForTimeout(1200);
  await expectComfortable(page, 'ticket');
  await press(page, '.ticket__play');
  await page.waitForSelector('.app[data-stage="playing"]');
  await page.getByRole('button', { name: 'Help' }).click();
  await page.waitForTimeout(700);
  await expectComfortable(page, 'help');
  await page.getByRole('button', { name: 'Just show me my wish' }).click();
  await page.waitForSelector('.app[data-stage="wish"]');
  await page.waitForTimeout(1800);
  await expectComfortable(page, 'card');
  await page.getByRole('button', { name: 'Send it to someone' }).click();
  await page.waitForTimeout(700);
  await expectComfortable(page, 'sharing');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: /some love/ }).click();
  await page.waitForTimeout(700);
  await expectComfortable(page, 'message');
});

for (const path of ['privacy/', '404.html', 'admin/']) {
  test(`the page ${path} is accessible`, async ({ page }) => {
    await page.goto(path);
    await page.waitForTimeout(600);
    await expectComfortable(page, path);
  });
}

test('the letter opens with the keyboard alone', async ({ page }) => {
  await page.goto('2027/magical-wish/?qa=1');
  await page.locator('.seal').focus();
  await page.keyboard.press('Enter');
  await page.waitForSelector('.ticket__play');
  await page.waitForTimeout(600);
  await page.locator('.ticket__play').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.app')).toHaveAttribute('data-stage', 'playing');
});

test('people who prefer less motion get the same journey', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('2027/hidden-under-snow/?qa=1&quality=low');
  await skipToCard(page);
  await expect(page.locator('.wish__card')).toBeVisible();
});

test('nothing is counted after a player says no', async ({ page, visit }) => {
  await page.goto('privacy/');
  await page.getByLabel('Count my visits').uncheck();
  await expect(page.locator('#answer')).toContainText('no longer counted');
  await page.goto('2027/magical-wish/?quality=low');
  await startGame(page);
  await page.waitForTimeout(4500);
  expect(visit.sent).toEqual([]);
});

test('the statistics hold no names, addresses or exact places', async ({ page, visit }) => {
  await page.goto('2027/magical-wish/?qa=1&quality=low#to=Sara&from=Ali');
  await skipToCard(page);
  await expect.poll(() => latest(visit, 'sessions', 'country')).toMatch(/^[A-Z]{2}$/);
  const fields = visit.sent.filter((write) => write.kind === 'sessions').flatMap((write) => Object.keys(write.fields));
  expect([...new Set(fields)].sort()).toEqual(['browser', 'country', 'device', 'lang', 'os', 'ref', 'v', 'visit', 'visitor']);
});

for (const [name, viewport] of [['small phone', { width: 320, height: 568 }], ['phone on its side', { width: 740, height: 360 }], ['tablet', { width: 820, height: 1180 }], ['wide screen', { width: 1920, height: 1080 }]] as const) {
  test(`everything fits on a ${name}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('2027/magical-wish/?qa=1&quality=low');
    const wide = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    await expect(page.locator('.seal')).toBeInViewport({ ratio: 1 });
    expect(await wide()).toBeLessThanOrEqual(0);
    await press(page, '.seal');
    await page.waitForSelector('.ticket__play');
    await page.waitForTimeout(900);
    await expect(page.locator('.ticket__play')).toBeInViewport({ ratio: 1 });
    await press(page, '.ticket__play');
    await page.waitForSelector('.app[data-stage="playing"]');
    await expect(page.getByRole('button', { name: 'Help' })).toBeInViewport({ ratio: 1 });
    await page.getByRole('button', { name: 'Help' }).click();
    await page.getByRole('button', { name: 'Just show me my wish' }).click();
    await page.waitForSelector('.app[data-stage="wish"]');
    expect(await wide()).toBeLessThanOrEqual(0);
  });
}
