import { existsSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { editions } from '../../shared/configuration/editions';
import type { Edition } from '../../shared/experience/edition';

/**
 * What the common parts expect from a year, checked before it can be published. A year that is still being made may be incomplete.
 * To check it early: NYG_YEAR=2028 npm test
 */
const files = import.meta.glob<{ edition: Edition }>('../../years/*/configuration/edition.ts', { eager: true });
const asked = Number(process.env.NYG_YEAR);
const ready = editions.filter(({ year, published }) => published || year === asked);

describe.each(ready.map((entry) => [entry.year, entry] as const))('the year %i is complete', (year, entry) => {
  const edition = files[`../../years/${year}/configuration/edition.ts`]?.edition;
  if (!edition) throw new Error(`years/${year}/configuration/edition.ts is missing`);
  const { games } = edition;
  const has = (file: string): boolean => existsSync(`years/${year}/${file}`);

  it('has the same name and number everywhere', () => {
    expect([edition.year, edition.name]).toEqual([entry.year, entry.name]);
  });

  it('has the welcome pictures under the names that the privacy page and the lost letter use', () => {
    expect(['welcome-portrait', 'welcome-landscape'].filter((name) => !has(`assets/${name}.webp`))).toEqual([]);
  });

  it('has different games with addresses that work in a link', () => {
    const slugs = games.map((game) => game.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(slugs.filter((slug) => !/^[a-z][a-z0-9-]{2,39}$/.test(slug))).toEqual([]);
    expect(slugs.length).toBeGreaterThan(1);
  });

  it('has a game for devices without 3D graphics', () => {
    expect(games.some((game) => !game.needs3d)).toBe(true);
  });

  it.each(games.map((game) => [game.slug, game] as const))('%s has five wishes, a preview for chats and an automatic player', (slug, game) => {
    const wishes = game.wishes;
    expect(has(`wishes/${slug}.ts`)).toBe(true);
    expect(wishes.length).toBeGreaterThanOrEqual(5);
    // Longer texts become small on the card.
    expect(wishes.filter(({ text }) => text.length > 150)).toEqual([]);
    // The database refuses every other id.
    expect(wishes.filter(({ id }) => !/^[a-z0-9-]{1,40}$/.test(id))).toEqual([]);
    expect(has(`tests/players/${slug}.mjs`)).toBe(true);
    expect(has(`previews/${slug}.jpg`)).toBe(true);
  });

  it('never uses the id of a wish twice', () => {
    const ids = games.flatMap((game) => game.wishes.map(({ id }) => id));
    expect(ids.filter((id, index) => ids.indexOf(id) !== index)).toEqual([]);
  });

  it('has light preview pictures', () => {
    const pictures = ['edition', ...games.map((game) => game.slug)].map((name) => `years/${year}/previews/${name}.jpg`);
    expect(pictures.filter((file) => !existsSync(file) || statSync(file).size > 300_000)).toEqual([]);
  });
});
