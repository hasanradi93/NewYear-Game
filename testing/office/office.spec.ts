import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { year } from '../tools/edition';

const DATABASE = 'http://127.0.0.1:8085/v1/projects/demo-newyear-game/databases/(default)/documents';

async function enter(page: Page, email = 'owner@example.com'): Promise<void> {
  await page.goto(`admin/?emulator=${email}`);
}

const tile = (page: Page, label: string) => page.locator('.tile', { hasText: label });
const count = async (page: Page, label: string): Promise<number> => Number((await tile(page, label).locator('dd').first().textContent())?.replace(/,/g, ''));

test('the owner sees every invented visit', async ({ page }) => {
  await enter(page);
  await expect(tile(page, 'Visits')).toContainText('700');
  for (const title of ['Activity', 'How far visits go', 'Countries', 'Where they came from', 'Devices']) {
    await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
  }
});

test('other Google accounts see nothing and are signed out', async ({ page }) => {
  await enter(page, 'stranger@example.com');
  await expect(page.getByText(/cannot open the post office/)).toBeVisible();
  await expect(page.locator('.tile')).toHaveCount(0);
});

test('the database refuses a stranger who asks directly', async ({ request }) => {
  for (const place of [`editions/${year}/sessions`, `editions/${year}/comments`, 'admins', 'audit', 'archives']) {
    expect((await request.get(`${DATABASE}/${place}`)).status(), place).toBe(403);
  }
});

test('filters change all numbers', async ({ page }) => {
  const choice = (name: string) => page.getByRole('combobox', { name, exact: true });
  await enter(page);
  await expect(tile(page, 'Visits')).toContainText('700');
  await choice('Country').selectOption({ label: 'Lebanon' });
  const lebanon = await count(page, 'Visits');
  expect(lebanon).toBeGreaterThan(50);
  expect(lebanon).toBeLessThan(400);
  await choice('Device').selectOption({ label: 'Phone' });
  expect(await count(page, 'Visits')).toBeLessThanOrEqual(lebanon);
  await choice('Period').selectOption({ label: 'Today' });
  expect(await count(page, 'Visits')).toBeLessThan(lebanon);
});

test('every section opens, and a visitor has a story', async ({ page }) => {
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  await enter(page);
  await expect(tile(page, 'Visits')).toContainText('700');
  for (const [tab, proof] of [['Games', 'Home Before Midnight'], ['Messages', 'Messages for you'], ['Data and safety', 'Diary']] as const) {
    await page.getByRole('navigation', { name: 'Sections' }).getByRole('button', { name: tab }).click();
    await expect(page.locator('#content')).toContainText(proof);
  }
  await page.getByRole('navigation', { name: 'Sections' }).getByRole('button', { name: 'Visitors' }).click();
  await page.locator('td .link').first().click();
  await expect(page.getByRole('dialog')).toBeVisible();
  expect(problems).toEqual([]);
});

test('messages are shown as text and can be marked', async ({ page }) => {
  await enter(page);
  await page.getByRole('navigation', { name: 'Sections' }).getByRole('button', { name: 'Messages' }).click();
  await expect(page.locator('.message').first()).toBeVisible();
  expect(await page.locator('.message blockquote script, .message blockquote b').count()).toBe(0);
  await page.locator('.message').first().getByRole('button', { name: 'Favourite' }).click();
  await page.locator('#content').getByRole('button', { name: 'Favourites' }).click();
  await expect(page.locator('.message')).toHaveCount(1);
});

test('exports are safe for Excel', async ({ page }) => {
  await enter(page);
  await expect(tile(page, 'Visits')).toContainText('700');
  await page.getByRole('navigation', { name: 'Sections' }).getByRole('button', { name: 'Data and safety' }).click();
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Messages' }).last().click()]);
  const csv = readFileSync(await file.path(), 'utf8');
  expect(csv).toContain("\"'=SUM(1,2) nice try\"");
  expect(csv).not.toContain('"=SUM');
});

test('counting can be paused and started again', async ({ page }) => {
  await enter(page);
  await page.getByRole('navigation', { name: 'Sections' }).getByRole('button', { name: 'Data and safety' }).click();
  await page.getByRole('button', { name: 'Pause counting' }).click();
  await expect(page.getByText(/Counting is paused/)).toBeVisible();
  await page.getByRole('button', { name: 'Start counting again' }).click();
  await expect(page.getByText(/are being counted/)).toBeVisible();
  await page.reload();
  await page.getByRole('navigation', { name: 'Sections' }).getByRole('button', { name: 'Data and safety' }).click();
  await expect(page.locator('#content')).toContainText(`Collecting statistics for ${year}`);
});

for (const colorScheme of ['light', 'dark'] as const) {
  test(`the dashboard is accessible in ${colorScheme} colours`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await enter(page);
    await expect(tile(page, 'Visits')).toContainText('700');
    await page.waitForTimeout(500);
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    expect(violations.map((entry) => `${entry.id}: ${entry.nodes[0]?.target.join(' ')} ${entry.nodes[0]?.failureSummary ?? ''}`)).toEqual([]);
  });
}

test('a flood can be cleaned up', async ({ page }) => {
  page.on('dialog', (dialog) => void dialog.accept());
  await enter(page);
  const sections = page.getByRole('navigation', { name: 'Sections' });
  await sections.getByRole('button', { name: 'Messages' }).click();
  await page.getByRole('button', { name: /^Delete all \d+ shown$/ }).click();
  await expect(page.locator('.message')).toHaveCount(0);
  await sections.getByRole('button', { name: 'Data and safety' }).click();
  await page.locator('#content').getByLabel('From').fill('2020-01-01T00:00');
  await page.getByRole('button', { name: 'Delete this time' }).click();
  await expect(page.getByText(/records deleted\.$/)).toBeVisible();
  await sections.getByRole('button', { name: 'Overview' }).click();
  await expect(tile(page, 'Visits')).toContainText('0');
});
