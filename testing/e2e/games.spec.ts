import type { Page } from '@playwright/test';
import { startGame, waitForCard } from '../tools/journey.mjs';
import { expect, games, latest, test } from './support';

interface Player {
  play(page: Page): Promise<void>;
}

/** The Firefox of the test computers has no 3D graphics. What happens then is tested in without-3d.spec.ts. */
const needs = async (page: Page, game: (typeof games)[number]): Promise<void> => {
  if (!('needs3d' in game)) return;
  const able = await page.evaluate(() => document.createElement('canvas').getContext('webgl2') !== null);
  test.skip(!able, 'this browser has no 3D graphics');
};

const steps = (page: Page) => page.evaluate(() => (window as unknown as { __game?: { inspect(): object } }).__game?.inspect());

for (const [index, game] of games.entries()) {
  test(`${game.title} can be played to the end and gives a wish`, async ({ page, visit }) => {
    await needs(page, game);
    await page.goto(`2027/${game.slug}/?qa=1&seed=${index + 11}`);
    await startGame(page);
    const player = (await import(`../players/${game.slug}.mjs`)) as Player;
    await player.play(page);
    await waitForCard(page);

    await expect(page.locator('.wish [role="status"]').first()).not.toBeEmpty();
    await expect(page.locator('.stamp--found')).toHaveCount(1);
    await expect.poll(() => latest(visit, 'plays', 'state')).toBe('completed');
    expect(Number(latest(visit, 'plays', 'ms'))).toBeGreaterThan(8000);
    expect(latest(visit, 'plays', 'wish')).toMatch(/^[a-z]+-[1-5]$/);
  });

  test(`${game.title} pauses for help and goes on`, async ({ page }) => {
    await needs(page, game);
    await page.goto(`2027/${game.slug}/?qa=1&seed=3&quality=low`);
    await startGame(page);
    await page.waitForTimeout(1200);
    await page.getByRole('button', { name: 'Help' }).click();
    await expect(page.getByRole('dialog', { name: 'How to play' })).toContainText(game.howTo);
    const before = JSON.stringify(await steps(page));
    await page.waitForTimeout(1200);
    expect(JSON.stringify(await steps(page)), 'nothing moves while the help is open').toBe(before);
    await page.getByRole('button', { name: 'Keep playing' }).click();
    await expect(page.locator('.app')).toHaveAttribute('data-stage', 'playing');
    await page.getByRole('button', { name: 'Sound' }).click();
    await expect(page.getByRole('button', { name: 'Sound' })).toHaveAttribute('aria-pressed', 'true');
  });
}

test('the surprise link brings a different game after each letter', async ({ page, visit }) => {
  await page.goto('2027/?qa=1&quality=low');
  const seen: (string | undefined)[] = [];
  for (let round = 0; round < 3; round += 1) {
    if (round === 0) await startGame(page);
    else {
      await page.getByRole('button', { name: 'Open another letter' }).click();
      await page.locator('.ticket__play').click({ force: true });
      await expect(page.locator('.app')).toHaveAttribute('data-stage', 'playing');
    }
    // Every letter is counted as a play of its own, a moment after the game has started.
    await expect.poll(() => visit.sent.filter(({ kind, fields }) => kind === 'plays' && fields.game).length).toBe(round + 1);
    seen.push(latest(visit, 'plays', 'game'));
    await page.getByRole('button', { name: 'Help' }).click();
    await page.getByRole('button', { name: 'Just show me my wish' }).click();
    await waitForCard(page);
  }
  expect(new Set(seen).size).toBe(3);
  await expect(page.locator('.stamp--found')).toHaveCount(3);
});
