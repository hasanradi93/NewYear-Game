import { createRandom } from '@shared/utilities/random';
import { describe, expect, it } from 'vitest';
import { ROUNDS, createPuzzle } from './generator';
import { allTurnsLeft, canTurn, flow, foxWay, isPath, neighbour, nextUseful, openSides, opposite, turnMask, wayLit, type Puzzle } from './puzzle';

const SEEDS = 1500;

/** Tap the way a helpful friend would: always the first tile that does not fit yet. */
function solve(puzzle: Puzzle): number {
  let taps = 0;
  for (let cell = nextUseful(puzzle); cell && !flow(puzzle).solved; cell = nextUseful(puzzle)) {
    cell.turn += 1;
    taps += 1;
    if (taps > 40) throw new Error('This round cannot be solved');
  }
  return taps;
}

describe.each(ROUNDS.map((plan, round) => ({ plan, round })))('round $round', ({ plan }) => {
  const puzzles = Array.from({ length: SEEDS }, (_, seed) => createPuzzle(createRandom(seed + 1), plan));

  it('is never solved at the start and always needs a sensible number of turns', () => {
    for (const puzzle of puzzles) {
      expect(flow(puzzle).solved).toBe(false);
      expect(allTurnsLeft(puzzle)).toBeGreaterThanOrEqual(plan.turns[0]);
      expect(allTurnsLeft(puzzle)).toBeLessThanOrEqual(plan.turns[1]);
    }
  });

  it('starts at the front, ends at the back and fills the whole board', () => {
    for (const { cells, start, goal, way, rows, columns } of puzzles) {
      expect(cells).toHaveLength(rows * columns);
      expect(cells[start]).toMatchObject({ row: rows - 1, kind: 'end', step: 0 });
      expect(cells[goal]).toMatchObject({ row: 0, kind: 'end', step: way.length - 1 });
      expect(way.length).toBeGreaterThanOrEqual(plan.way[0]);
      expect(way.length).toBeLessThanOrEqual(plan.way[1]);
    }
  });

  it('can always be solved, and the fox finds a connected way', () => {
    for (const puzzle of puzzles) {
      const taps = solve(puzzle);
      expect(taps).toBeLessThanOrEqual(plan.turns[1]);
      const light = flow(puzzle);
      expect(light.solved).toBe(true);
      expect(wayLit(puzzle, light)).toBe(1);
      const steps = foxWay(puzzle, light);
      expect(steps[0]).toBe(puzzle.start);
      expect(steps.at(-1)).toBe(puzzle.goal);
      for (let i = 1; i < steps.length; i += 1) {
        const side = ([0, 1, 2, 3] as const).find((entry) => neighbour(puzzle, steps[i - 1]!, entry) === steps[i])!;
        expect(openSides(puzzle.cells[steps[i - 1]!]!) & (1 << side)).toBeTruthy();
        expect(openSides(puzzle.cells[steps[i]!]!) & (1 << opposite(side))).toBeTruthy();
      }
    }
  });

  it('has false paths and a garden, but never a way that hides behind tall trees more than needed', () => {
    for (const { cells } of puzzles) {
      const branches = cells.filter((cell) => canTurn(cell) && cell.step < 0).length;
      expect(branches).toBeGreaterThanOrEqual(plan.branches[0]);
      expect(branches).toBeLessThanOrEqual(plan.branches[1]);
      expect(cells.filter((cell) => cell.kind === 'cabin').length).toBeLessThanOrEqual(1);
      expect(cells.some((cell) => !isPath(cell.kind))).toBe(true);
    }
  });
});

describe('turning', () => {
  it('moves an open side clockwise', () => {
    expect(turnMask(0b0001, 1)).toBe(0b0010);
    expect(turnMask(0b1000, 1)).toBe(0b0001);
    expect(turnMask(0b0101, 2)).toBe(0b0101);
  });

  it('gives the same round for the same seed', () => {
    const [a, b] = [createPuzzle(createRandom(5), ROUNDS[1]!), createPuzzle(createRandom(5), ROUNDS[1]!)];
    expect(a).toEqual(b);
  });
});
