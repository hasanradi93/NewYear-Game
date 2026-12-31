import type { Cell, Side } from './puzzle';

/** Where the tiles lie. On wide screens the same garden is turned a quarter: the fox starts left, the gift waits right. */
export interface Layout {
  readonly columns: number;
  readonly rows: number;
  /** Quarter turns of the whole garden, 0 or 1. */
  readonly quarter: 0 | 1;
  /** Tiles from left to right and from front to back, as they lie in the box. */
  readonly wide: number;
  readonly deep: number;
  x(cell: Pick<Cell, 'column' | 'row'>): number;
  z(cell: Pick<Cell, 'column' | 'row'>): number;
  /** The tile nearest to a place in the box, or null outside the garden. */
  cellAt(x: number, z: number): { column: number; row: number } | null;
  /** From a side of the screen (0 away, 1 right ...) to a side of the garden. */
  sideOf(screen: Side): Side;
}

/** A finger may miss the garden by this much and still mean the tile at its edge. */
const FORGIVE = 0.45;

export function createLayout(columns: number, rows: number, sideways: boolean): Layout {
  const [wide, deep] = sideways ? [rows, columns] : [columns, rows];
  return {
    columns,
    rows,
    wide,
    deep,
    quarter: sideways ? 1 : 0,
    x: (cell) => (sideways ? (rows - 1) / 2 - cell.row : cell.column - (columns - 1) / 2),
    z: (cell) => (sideways ? cell.column - (columns - 1) / 2 : cell.row - (rows - 1) / 2),
    cellAt(x, z) {
      if (Math.abs(x) > wide / 2 + FORGIVE || Math.abs(z) > deep / 2 + FORGIVE) return null;
      const column = (sideways ? z : x) + (columns - 1) / 2;
      const row = sideways ? (rows - 1) / 2 - x : z + (rows - 1) / 2;
      const fit = (value: number, count: number): number => Math.min(count - 1, Math.max(0, Math.round(value)));
      return { column: fit(column, columns), row: fit(row, rows) };
    },
    sideOf: (screen) => (sideways ? (((screen + 3) % 4) as Side) : screen),
  };
}
