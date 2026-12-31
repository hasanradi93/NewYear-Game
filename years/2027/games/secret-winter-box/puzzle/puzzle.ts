/** The board without any picture: tiles, their open sides and the light that flows through them. */

/** Sides seen from above: 0 away from the player, 1 right, 2 towards the player, 3 left. */
export type Side = 0 | 1 | 2 | 3;
export const SIDES: readonly Side[] = [0, 1, 2, 3];

export type PathKind = 'end' | 'straight' | 'curve' | 'tee' | 'cross';
export type DecorKind = 'pine' | 'grove' | 'bush' | 'pond' | 'snowman' | 'cabin';
export type CellKind = PathKind | DecorKind;

/** Open sides of a tile that has not been turned, one bit per side. */
export const PORTS: Record<PathKind, number> = { end: 0b0001, straight: 0b0101, curve: 0b0011, tee: 0b1011, cross: 0b1111 };
/** After this many quarter turns a tile looks the same again. */
export const PERIOD: Record<PathKind, number> = { end: 4, straight: 2, curve: 4, tee: 4, cross: 1 };

export interface Cell {
  readonly index: number;
  readonly column: number;
  readonly row: number;
  readonly kind: CellKind;
  /** The turn that belongs to the planned way. */
  readonly answer: number;
  /** Place on the way from the fox to the gift, or -1. */
  readonly step: number;
  /** Quarter turns clockwise. It only grows, so the picture always turns the right way round. */
  turn: number;
}

export interface Puzzle {
  readonly columns: number;
  readonly rows: number;
  readonly cells: readonly Cell[];
  readonly start: number;
  readonly goal: number;
  /** The planned way, from the fox to the gift. */
  readonly way: readonly number[];
}

export interface LitCell {
  readonly index: number;
  /** The side the light came in, or -1 where it begins. */
  readonly from: Side | -1;
  /** How many tiles the light walked. */
  readonly depth: number;
  readonly before: number;
}

export interface Flow {
  readonly lit: ReadonlyMap<number, LitCell>;
  /** Pines, cabins and friends that a path leads to, and the last tile of that path. */
  readonly visited: ReadonlyMap<number, number>;
  readonly solved: boolean;
}

export const isPath = (kind: CellKind): kind is PathKind => kind in PORTS;
export const opposite = (side: Side): Side => ((side + 2) % 4) as Side;
export const turnMask = (mask: number, turn: number): number => {
  const by = ((turn % 4) + 4) % 4;
  return ((mask << by) | (mask >> (4 - by))) & 0b1111;
};
export const canTurn = (cell: Cell): boolean => isPath(cell.kind) && cell.kind !== 'end';

export function openSides(cell: Cell): number {
  return isPath(cell.kind) ? turnMask(PORTS[cell.kind], cell.turn) : 0;
}

export function neighbour(board: { columns: number; rows: number }, index: number, side: Side): number {
  const column = (index % board.columns) + (side === 1 ? 1 : side === 3 ? -1 : 0);
  const row = Math.floor(index / board.columns) + (side === 2 ? 1 : side === 0 ? -1 : 0);
  return column < 0 || row < 0 || column >= board.columns || row >= board.rows ? -1 : row * board.columns + column;
}

/** Let the light walk from the fox through every connected tile. */
export function flow(puzzle: Puzzle): Flow {
  const lit = new Map<number, LitCell>([[puzzle.start, { index: puzzle.start, from: -1, depth: 0, before: -1 }]]);
  const visited = new Map<number, number>();
  const queue = [puzzle.start];
  for (let next = queue.shift(); next !== undefined; next = queue.shift()) {
    const cell = puzzle.cells[next]!;
    const { depth } = lit.get(next)!;
    if (next === puzzle.goal) continue;
    for (const side of SIDES) {
      if (!(openSides(cell) & (1 << side))) continue;
      const beside = neighbour(puzzle, next, side);
      const other = puzzle.cells[beside];
      if (!other) continue;
      if (!isPath(other.kind)) {
        if (!visited.has(beside)) visited.set(beside, next);
      } else if (!lit.has(beside) && openSides(other) & (1 << opposite(side))) {
        lit.set(beside, { index: beside, from: opposite(side), depth: depth + 1, before: next });
        queue.push(beside);
      }
    }
  }
  return { lit, visited, solved: lit.has(puzzle.goal) };
}

/** Turns this tile still needs to fit the planned way. */
export function turnsLeft(cell: Cell): number {
  if (!canTurn(cell) || cell.step < 0) return 0;
  const period = PERIOD[cell.kind as PathKind];
  return (((cell.answer - cell.turn) % period) + period) % period;
}

export const allTurnsLeft = (puzzle: Puzzle): number => puzzle.cells.reduce((sum, cell) => sum + turnsLeft(cell), 0);

/** The tile a friend would point at: the first one on the way that does not fit yet. */
export function nextUseful(puzzle: Puzzle): Cell | null {
  for (const index of puzzle.way) {
    const cell = puzzle.cells[index]!;
    if (turnsLeft(cell) > 0) return cell;
  }
  return null;
}

/** The tiles the fox walks over, from its own place to the gift. */
export function foxWay(puzzle: Puzzle, light: Flow): number[] {
  const steps: number[] = [];
  for (let at = puzzle.goal; at >= 0; at = light.lit.get(at)?.before ?? -1) steps.unshift(at);
  return steps;
}

/** How much of the planned way is lit without a gap, 0 to 1. */
export function wayLit(puzzle: Puzzle, light: Flow): number {
  if (light.solved) return 1;
  let done = 0;
  while (done < puzzle.way.length && light.lit.has(puzzle.way[done]!)) done += 1;
  return (done - 1) / (puzzle.way.length - 1);
}
