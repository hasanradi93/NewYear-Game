import { openLetter, pressPlay, startGame, waitForCard } from '../tools/journey.mjs';
import { expect, games, latest, test, year } from './support';

/** The same as a very old phone or a locked-down office computer. */
const forget3d = (): void => {
  const original = HTMLCanvasElement.prototype.getContext as (this: HTMLCanvasElement, kind: string, options?: unknown) => unknown;
  Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
    value(this: HTMLCanvasElement, kind: string, options?: unknown) {
      return kind.includes('webgl') ? null : original.call(this, kind, options);
    },
  });
};

/** The old ticket fades away while the new one arrives. */
const TICKET = '.view:not(.view--leaving) .ticket';

const in3d = games.filter((game) => game.needs3d);

test.beforeEach(({ page }) => page.addInitScript(forget3d));

test('without 3D graphics a link to a 3D game brings another surprise', async ({ page, visit }) => {
  test.skip(in3d.length === 0, 'this year has no game that needs 3D graphics');
  const wanted = in3d[0]!;
  await page.goto(`${year}/${wanted.slug}/?qa=1&quality=low`);
  await openLetter(page);
  await expect(page.locator(TICKET)).toContainText(wanted.title);
  await pressPlay(page);
  await expect(page.getByText('this is another surprise')).toBeVisible();
  await expect(page.locator(TICKET)).not.toContainText(wanted.title);
  await pressPlay(page);
  await expect(page.locator('.app')).toHaveAttribute('data-stage', 'playing');
  await page.getByRole('button', { name: 'Help' }).click();
  await page.getByRole('button', { name: 'Just show me my wish' }).click();
  await waitForCard(page);
  // The page may say in the console why the game did not start, and nothing else.
  expect(visit.problems.filter((text) => !/WebGL|could not start/.test(text))).toEqual([]);
  visit.problems.length = 0;
});

test('without 3D graphics the surprise is always a game that works', async ({ page, visit }) => {
  for (let visitor = 0; visitor < 4; visitor += 1) {
    await page.goto(`${year}/?qa=1&quality=low&visitor=${visitor}`);
    await startGame(page);
    await expect.poll(() => latest(visit, 'plays', 'game')).toBeTruthy();
    expect(in3d.map((game) => game.slug)).not.toContain(latest(visit, 'plays', 'game'));
    visit.sent.length = 0;
  }
});
