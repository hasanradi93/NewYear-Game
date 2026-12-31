import type { RandomSource } from '@shared/utilities/random';
import { PERIOD, PORTS, SIDES, allTurnsLeft, flow, isPath, neighbour, opposite, turnMask, turnsLeft, wayLit, type Cell, type CellKind, type DecorKind, type PathKind, type Puzzle, type Side } from './puzzle';

export interface RoundPlan {
  readonly columns: number;
  readonly rows: number;
  /** Tiles from the fox to the gift, both included. */
  readonly way: readonly [min: number, max: number];
  readonly branches: readonly [min: number, max: number];
  /** Taps a perfect player needs. */
  readonly turns: readonly [min: number, max: number];
  /** The most quarter turns one tile may need. */
  readonly patience: number;
}

export const ROUNDS: readonly RoundPlan[] = [
  { columns: 3, rows: 3, way: [5, 6], branches: [0, 0], turns: [2, 4], patience: 2 },
  { columns: 4, rows: 5, way: [9, 12], branches: [2, 3], turns: [7, 10], patience: 3 },
];

type Draft = { kind: CellKind; ports: number; step: number };

/** A round is made from a real way first and mixed up afterwards, so it can always be solved. */
export function createPuzzle(random: RandomSource, plan: RoundPlan): Puzzle {
  for (let attempt = 0; ; attempt += 1) {
    const way = findWay(random, plan);
    if (!way) continue;
    const drafts = layPath(plan, way);
    if (!addBranches(random, plan, drafts, way)) continue;
    plantGarden(random, plan, drafts);
    const puzzle = mixUp(random, plan, drafts, way, attempt > 300);
    if (puzzle) return puzzle;
  }
}

/** A random walk from the front row to the back row that never crosses itself. */
function findWay(random: RandomSource, plan: RoundPlan): number[] | null {
  const start = (plan.rows - 1) * plan.columns + random.int(0, plan.columns - 1);
  const goal = random.int(0, plan.columns - 1);
  const length = random.int(plan.way[0], plan.way[1]);
  let budget = 900;
  const walk = (way: number[]): number[] | null => {
    const here = way[way.length - 1]!;
    if (here === goal) return way.length === length ? way : null;
    if (way.length >= length || (budget -= 1) < 0) return null;
    for (const side of random.shuffle(SIDES)) {
      const next = neighbour(plan, here, side);
      if (next < 0 || way.includes(next)) continue;
      const found = walk([...way, next]);
      if (found) return found;
    }
    return null;
  };
  return walk([start]);
}

const sideTo = (plan: RoundPlan, from: number, to: number): Side => SIDES.find((side) => neighbour(plan, from, side) === to)!;

function layPath(plan: RoundPlan, way: readonly number[]): (Draft | undefined)[] {
  const drafts: (Draft | undefined)[] = Array.from({ length: plan.columns * plan.rows });
  way.forEach((index, step) => {
    let ports = 0;
    for (const other of [way[step - 1], way[step + 1]]) if (other !== undefined) ports |= 1 << sideTo(plan, index, other);
    drafts[index] = { kind: kindOf(ports), ports, step };
  });
  return drafts;
}

function kindOf(ports: number): PathKind {
  const open = SIDES.filter((side) => ports & (1 << side));
  if (open.length === 1) return 'end';
  if (open.length === 2) return (open[1]! - open[0]!) % 2 === 0 ? 'straight' : 'curve';
  return open.length === 3 ? 'tee' : 'cross';
}

/** Side paths that leave the real way and end in the garden, best in front of somebody nice. */
function addBranches(random: RandomSource, plan: RoundPlan, drafts: (Draft | undefined)[], way: readonly number[]): boolean {
  const wanted = random.int(plan.branches[0], plan.branches[1]);
  let made = 0;
  for (const index of random.shuffle(way.slice(1, -1))) {
    if (made === wanted) break;
    const draft = drafts[index]!;
    if (draft.kind === 'tee') continue;
    const exits = random.shuffle(SIDES).filter((side) => {
      const beside = neighbour(plan, index, side);
      return beside >= 0 && !drafts[beside];
    });
    const side = exits[0];
    if (side === undefined) continue;
    const branch = neighbour(plan, index, side);
    const back = opposite(side);
    const onward = random.shuffle(SIDES).filter((exit) => exit !== back && neighbour(plan, branch, exit) >= 0);
    const garden = onward.find((exit) => !drafts[neighbour(plan, branch, exit)]);
    const exit = garden ?? onward[0]!;
    draft.ports |= 1 << side;
    draft.kind = kindOf(draft.ports);
    const ports = (1 << back) | (1 << exit);
    drafts[branch] = { kind: kindOf(ports), ports, step: -1 };
    made += 1;
  }
  return made === wanted;
}

const TALL: readonly DecorKind[] = ['cabin', 'pine', 'grove', 'pine', 'grove'];
const LOW: readonly DecorKind[] = ['snowman', 'pond', 'bush', 'grove', 'bush'];

/** Everything that is not a path becomes garden. Tall things stand where they hide no path, on upright and on wide screens. */
function plantGarden(random: RandomSource, plan: RoundPlan, drafts: (Draft | undefined)[]): void {
  const hides = (index: number): boolean => ([0, 3] as const).some((side) => {
    const behind = drafts[neighbour(plan, index, side)];
    return behind !== undefined && isPath(behind.kind);
  });
  const free = random.shuffle(drafts.flatMap((draft, index) => (draft ? [] : [index])));
  const groups = [free.filter((index) => !hides(index)), free.filter(hides)];
  groups.forEach((group, low) => {
    const deck = low ? LOW : TALL;
    group.forEach((index, place) => {
      drafts[index] = { kind: deck[place] ?? random.pick(['grove', 'bush']), ports: 0, step: -1 };
    });
  });
}

/** Turn the tiles away from the answer. Returns null when the result is too easy, too long or already solved. */
function mixUp(random: RandomSource, plan: RoundPlan, drafts: readonly (Draft | undefined)[], way: readonly number[], relaxed: boolean): Puzzle | null {
  const cells: Cell[] = drafts.map((draft, index) => {
    const { kind, ports, step } = draft!;
    const place = { index, column: index % plan.columns, row: Math.floor(index / plan.columns), kind, step };
    if (!isPath(kind)) return { ...place, answer: 0, turn: 0 };
    const answer = SIDES.find((turn) => turnMask(PORTS[kind], turn) === ports)!;
    if (kind === 'end') return { ...place, answer, turn: answer };
    const needed = step === 1 ? 1 : random.pick([0, 1, 1, 1, 2, 2, 3]);
    const extra = Math.min(needed, plan.patience, PERIOD[kind] - 1);
    const alike = PERIOD[kind] === 4 ? 0 : PERIOD[kind] * random.int(0, 4 / PERIOD[kind] - 1);
    return { ...place, answer, turn: answer + 4 - extra + alike };
  });
  const puzzle: Puzzle = { columns: plan.columns, rows: plan.rows, cells, start: way[0]!, goal: way[way.length - 1]!, way };
  const turns = allTurnsLeft(puzzle);
  const light = flow(puzzle);
  if (light.solved || turns < 1) return null;
  if (relaxed) return puzzle;
  const patient = cells.filter((cell) => turnsLeft(cell) === 3).length <= 1;
  return turns >= plan.turns[0] && turns <= plan.turns[1] && patient && wayLit(puzzle, light) < 0.4 ? puzzle : null;
}
