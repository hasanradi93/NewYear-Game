import data from '../assets/village.json';

/** The size of the village in units. One unit is one CSS pixel on a normal phone held upright. `eyes` is the height wide screens look at. */
export const VILLAGE = { width: 1800, height: 760, eyes: 470 } as const;

export type MarkName = keyof typeof data.marks;

export interface Mark {
  x: number;
  y: number;
  /** Village units per metre at this distance: things far away are smaller. */
  size: number;
}

/** Named places, written by the Blender scene that painted the village (modeling/scenes/mice/village.py of this year). */
export function mark(name: MarkName): Mark {
  const [x = 0, y = 0, size = 1] = data.marks[name];
  return { x, y, size };
}

export interface Bulb {
  x: number;
  y: number;
  colour: number;
}

export const bulbs: readonly Bulb[] = data.bulbs.map(([x = 0, y = 0, colour = 0]) => ({ x, y, colour }));
/** "r, g, b" of the party lights. */
export const bulbColours: readonly string[] = data.colours;

export interface Pane {
  /** The house it belongs to. */
  home: string;
  /** Large windows look at us and may have somebody behind them. */
  large: boolean;
  /** Was the light on when the village was painted? */
  lit: boolean;
  /** Four corners, clockwise from the top left: x, y, x, y ... */
  corners: readonly number[];
}

export const panes: readonly Pane[] = data.panes.map(({ home, large, lit, corners }) => ({ home, large, lit, corners }));
