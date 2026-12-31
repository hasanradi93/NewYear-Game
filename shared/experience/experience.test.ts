import { describe, expect, it } from 'vitest';
import { cleanMessage, cleanName } from '../security/sanitize';
import { siteBasePath } from '../configuration/brand';
import { editionLink, gameLink, lastingPath, readNames } from '../sharing/links';
import { createRandom } from '../utilities/random';
import { chooseGame, chooseWish } from './chooser';
import type { GameFacts, Wish } from './edition';
import { createSurprises } from './surprises';

const games = ['a', 'b', 'c', 'd', 'e'].map((slug) => ({ slug }) as GameFacts);
const wishes: Wish[] = ['1', '2', '3'].map((id) => ({ id, text: id }));
const progress = (last: string | null, finished: Record<string, number>) => ({
  last,
  timesFinished: (slug: string) => finished[slug] ?? 0,
});

describe('choosing a game', () => {
  it('can choose every game for a new player', () => {
    const random = createRandom(1);
    const seen = new Set(Array.from({ length: 300 }, () => chooseGame(games, progress(null, {}), random).slug));
    expect([...seen].sort()).toEqual(['a', 'b', 'c', 'd', 'e']);
  });

  it('offers undiscovered games before repeating', () => {
    const random = createRandom(2);
    for (let i = 0; i < 100; i += 1) {
      expect(['d', 'e']).toContain(chooseGame(games, progress('c', { a: 1, b: 2, c: 1 }), random).slug);
    }
  });

  it('never repeats the game that was just played', () => {
    const random = createRandom(3);
    const all = { a: 1, b: 1, c: 1, d: 1, e: 1 };
    for (let i = 0; i < 200; i += 1) expect(chooseGame(games, progress('a', all), random, 'b').slug).not.toBe('b');
  });

  it('still works with a single game', () => {
    expect(chooseGame([games[0]!], progress('a', { a: 3 }), createRandom(4)).slug).toBe('a');
  });
});

describe('surprises on a device that cannot do everything', () => {
  const mixed: GameFacts[] = games.map((game, index) => ({ ...game, needs3d: index < 2 }));

  it('never offers a 3D game without 3D graphics', () => {
    const surprises = createSurprises(mixed, progress(null, {}), createRandom(6), () => false);
    for (let i = 0; i < 100; i += 1) expect(['c', 'd', 'e']).toContain(surprises.next().slug);
  });

  it('does not come back to a game that did not start', () => {
    const surprises = createSurprises(mixed, progress(null, {}), createRandom(7), () => true);
    expect(surprises.giveUpOn(mixed[2]!)).toBe(true);
    for (let i = 0; i < 100; i += 1) expect(surprises.next().slug).not.toBe('c');
    for (const game of [mixed[0]!, mixed[1]!, mixed[3]!]) expect(surprises.giveUpOn(game)).toBe(true);
    expect(surprises.giveUpOn(mixed[4]!)).toBe(false);
  });
});

describe('choosing a wish', () => {
  it('shows unseen wishes first, then avoids the latest one', () => {
    const random = createRandom(5);
    for (let i = 0; i < 50; i += 1) {
      expect(chooseWish(wishes, ['1', '2'], random).id).toBe('3');
      expect(chooseWish(wishes, ['1', '2', '3'], random).id).not.toBe('3');
    }
  });
});

describe('names in links', () => {
  it('keeps names in any language and survives a round trip', () => {
    for (const name of ['Sara', 'حسن', 'Zoë', 'José María', "D'Angelo", 'Mama ❤️', 'Teta (Salma)', 'Rami 👋🏽', 'Lina 🇱🇧']) {
      const link = gameLink(2027, 'magical-wish', { to: name, from: 'Ali' });
      expect(readNames(new URL(link).hash)).toEqual({ to: name, from: 'Ali' });
    }
  });

  it('removes markup, links and hidden characters', () => {
    expect(cleanName('<img src=x onerror=alert(1)>')).not.toMatch(/[<>=]/);
    expect(cleanName('evil.com')).toBe('evil com');
    expect(cleanName('Sa\u202era\u0000')).toBe('Sara');
    expect([...cleanName('x'.repeat(200))]).toHaveLength(24);
  });

  it('gives the front door the year, and leaves every other address alone', () => {
    expect(lastingPath(siteBasePath, 2027)).toBe(`${siteBasePath}2027/`);
    expect(lastingPath(`${siteBasePath}index.html`, 2028)).toBe(`${siteBasePath}2028/`);
    for (const path of ['2027/', '2027/magical-wish/']) expect(lastingPath(siteBasePath + path, 2027)).toBe(siteBasePath + path);
  });

  it('leaves the link clean when nobody is named', () => {
    expect(editionLink(2027)).toMatch(/\/2027\/$/);
  });
});

describe('messages', () => {
  it('keeps short paragraphs and limits the length', () => {
    expect(cleanMessage('  Hello\r\n\r\n\r\n\r\nHassan  ')).toBe('Hello\n\nHassan');
    expect([...cleanMessage('é'.repeat(900))]).toHaveLength(400);
  });
});
