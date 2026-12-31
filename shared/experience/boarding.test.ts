import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createBoarder } from './boarding';
import type { GameSession } from './game-session';

const yes = async (): Promise<boolean> => true;
const no = async (): Promise<boolean> => false;

/** Sessions that load or fail in this order. */
function theatre(...works: boolean[]) {
  const destroyed: number[] = [];
  let opened = 0;
  const start = (): GameSession => {
    const number = opened;
    opened += 1;
    const ready = works[number] ? Promise.resolve() : Promise.reject(new Error('no file'));
    return { ready, destroy: () => destroyed.push(number) } as unknown as GameSession;
  };
  return { start, destroyed, opened: () => opened };
}

describe('getting into a game', () => {
  beforeEach(() => void vi.spyOn(console, 'warn').mockImplementation(() => undefined));
  afterEach(() => void vi.restoreAllMocks());

  it('begins loading while the player still reads the ticket', async () => {
    const { start, opened } = theatre(true);
    const boarder = createBoarder(start, yes);
    expect(opened()).toBe(1);
    expect(await boarder.board()).toBe(boarder.session);
    expect(opened()).toBe(1);
  });

  it('tries once more after a short break in the connection', async () => {
    const { start, destroyed } = theatre(false, true);
    const boarder = createBoarder(start, yes);
    expect(await boarder.board()).toBe(boarder.session);
    expect(destroyed).toEqual([0]);
  });

  it('waits for the connection instead of blaming the game', async () => {
    const { start } = theatre(false, true);
    const online = vi.fn(no);
    const boarder = createBoarder(start, online);
    expect(await boarder.board()).toBe('offline');
    expect(boarder.session).toBeNull();
    expect(await boarder.board()).toBe(boarder.session);
  });

  it('gives up on a game that does not work here although the website answers', async () => {
    const { start, destroyed } = theatre(false, false);
    expect(await createBoarder(start, yes).board()).toBe('broken');
    expect(destroyed).toEqual([0, 1]);
  });
});
