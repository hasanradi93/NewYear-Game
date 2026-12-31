import { existsSync } from 'node:fs';
import { siteUrl } from '../../shared/configuration/brand';
import { expect, games, test } from './support';

const editionPages = [
  { path: '', title: 'Happy New Year 2027', preview: 'edition' },
  { path: '2027/', title: 'Happy New Year 2027', preview: 'edition' },
  ...games.map((game) => ({ path: `2027/${game.slug}/`, title: game.title, preview: game.slug })),
];

for (const { path, title, preview } of editionPages) {
  test(`the link /${path} opens the letter and shows a preview in chats`, async ({ page, request }) => {
    await page.goto(path);
    await expect(page.locator('.app')).toHaveAttribute('data-stage', 'welcome');
    await expect(page.locator('.seal')).toBeVisible();
    await expect(page).toHaveTitle(new RegExp(title.replace('?', '\\?')));

    const meta = (name: string) => page.locator(`meta[property="${name}"]`).getAttribute('content');
    expect(await meta('og:url')).toBe(siteUrl + path);
    const picture = (await meta('og:image')) ?? '';
    expect(picture).toBe(`${siteUrl}previews/2027/${preview}.jpg`);
    test.skip(!existsSync(`public/previews/2027/${preview}.jpg`), 'this picture is still being made');
    const file = await request.get(picture.replace(siteUrl, ''));
    expect(file.ok()).toBe(true);
    expect((await file.body()).length).toBeLessThan(300_000);
  });
}

test('a direct link still works after a refresh', async ({ page }) => {
  await page.goto('2027/secret-winter-box/');
  await page.reload();
  await expect(page.locator('.app')).toHaveAttribute('data-game', 'secret-winter-box');
  await expect(page.locator('.seal')).toBeVisible();
});

test('every page carries its own security policy', async ({ page }) => {
  for (const path of ['', '2027/magical-wish/', 'admin/', 'privacy/', '404.html']) {
    await page.goto(path);
    const policy = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content');
    expect(policy, path).toContain("default-src 'none'");
    expect(policy, path).not.toContain('unsafe');
  }
});

test('an address that does not exist leads back to the letter', async ({ page }) => {
  await page.goto('404.html');
  await expect(page.getByRole('heading')).toContainText('lost in the snow');
  await page.getByRole('link', { name: 'Open my New Year letter' }).click();
  await expect(page.locator('.seal')).toBeVisible();
});

test('names in the link make the letter personal and stay on the device', async ({ page, visit }) => {
  await page.goto('2027/#to=Sara&from=Ali');
  await expect(page.locator('.welcome')).toContainText('Sara');
  await expect(page.locator('.welcome')).toContainText('Ali');
  await page.waitForTimeout(4500);
  expect(visit.sent.length).toBeGreaterThan(0);
  expect(JSON.stringify(visit.sent)).not.toMatch(/Sara|Ali\b/);
});

test('code in a name is shown as plain text', async ({ page }) => {
  await page.goto(`2027/#to=${encodeURIComponent('<img src=x onerror=alert(1)>')}`);
  await expect(page.locator('.seal')).toBeVisible();
  expect(await page.locator('.welcome img[src="x"]').count()).toBe(0);
});

test('the dashboard shows nothing without signing in', async ({ page }) => {
  await page.goto('admin/');
  await expect(page.getByRole('button', { name: /Google/ })).toBeVisible();
  await expect(page.locator('.tiles')).toHaveCount(0);
});
