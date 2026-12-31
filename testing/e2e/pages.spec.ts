import { siteUrl } from '../../shared/configuration/brand';
import { currentYear, publishedEditions } from '../../shared/configuration/editions';
import { readManifest } from '../tools/edition';
import { expect, games, LIGHT, test, year } from './support';

/** Every link that was ever shared: the front door, all published years and all their games. */
const editions = await Promise.all(publishedEditions.map((edition) => readManifest(edition.year)));
const links = [
  { path: '', title: `Happy New Year ${currentYear}`, preview: `${currentYear}/edition` },
  ...editions.flatMap((edition) => [
    { path: `${edition.year}/`, title: `Happy New Year ${edition.year}`, preview: `${edition.year}/edition` },
    ...edition.games.map((game) => ({ path: `${edition.year}/${game.slug}/`, title: game.title, preview: `${edition.year}/${game.slug}` })),
  ]),
];

for (const { path, title, preview } of links) {
  test(`the link /${path} opens the letter and shows a preview in chats`, async ({ page, request }) => {
    await page.goto(path);
    await expect(page.locator('.app')).toHaveAttribute('data-stage', 'welcome');
    await expect(page.locator('.seal')).toBeVisible();
    await expect(page).toHaveTitle(new RegExp(title.replace('?', '\\?')));

    const meta = (name: string) => page.locator(`meta[property="${name}"]`).getAttribute('content');
    // The front door names the year too, so a copied link still opens the same letter years later.
    const lasting = path || `${currentYear}/`;
    expect(new URL(page.url()).pathname).toBe(new URL(siteUrl + lasting).pathname);
    expect(await meta('og:url')).toBe(siteUrl + lasting);
    const picture = (await meta('og:image')) ?? '';
    expect(picture).toBe(`${siteUrl}previews/${preview}.jpg`);
    const file = await request.get(picture.replace(siteUrl, ''));
    expect(file.ok()).toBe(true);
    expect((await file.body()).length).toBeLessThan(300_000);
  });
}

test('a direct link still works after a refresh', async ({ page }) => {
  await page.goto(`${year}/${games[0]?.slug}/`);
  await page.reload();
  await expect(page.locator('.app')).toHaveAttribute('data-game', games[0]?.slug ?? '');
  await expect(page.locator('.seal')).toBeVisible();
});

test('every page carries its own security policy', async ({ page }) => {
  for (const path of ['', LIGHT, 'admin/', 'privacy/', '404.html']) {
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
  await page.goto(`${year}/#to=Sara&from=Ali`);
  await expect(page.locator('.welcome')).toContainText('Sara');
  await expect(page.locator('.welcome')).toContainText('Ali');
  await page.waitForTimeout(4500);
  expect(visit.sent.length).toBeGreaterThan(0);
  expect(JSON.stringify(visit.sent)).not.toMatch(/Sara|Ali\b/);
});

test('names survive when the front door adds the year to the address', async ({ page }) => {
  await page.goto('?qa=1#to=Sara&from=Ali');
  await expect(page.locator('.welcome')).toContainText('Sara');
  expect(page.url()).toMatch(new RegExp(`/${currentYear}/\\?qa=1#to=Sara&from=Ali$`));
  await page.reload();
  await expect(page.locator('.welcome')).toContainText('Sara');
});

test('code in a name is shown as plain text', async ({ page }) => {
  await page.goto(`${year}/#to=${encodeURIComponent('<img src=x onerror=alert(1)>')}`);
  await expect(page.locator('.seal')).toBeVisible();
  expect(await page.locator('.welcome img[src="x"]').count()).toBe(0);
});

test('the dashboard shows nothing without signing in', async ({ page }) => {
  await page.goto('admin/');
  await expect(page.getByRole('button', { name: /Google/ })).toBeVisible();
  await expect(page.locator('.tiles')).toHaveCount(0);
});
