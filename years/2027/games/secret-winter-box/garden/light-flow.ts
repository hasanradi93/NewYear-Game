import { clamp } from '@shared/utilities/math';
import { flow, isPath, turnMask, type Cell, type Flow, type Puzzle } from '../puzzle/puzzle';
import type { TileMotion } from './tile-motion';

/** What the shader needs to know about the light in one tile. */
export interface TileLight {
  /** 0 the light just came in, 1 it reached the far side. */
  walked: number;
  /** The side it came in, as the tile sees it. 4 means it began in the middle. */
  entry: number;
  power: number;
  /** Pines, windows and friends: how awake they are. */
  awake: number;
  /** A short golden flash. */
  flash: number;
}

export interface FlowEvents {
  /** The light reached a lantern. `depth` counts the tiles from the fox. */
  onLantern(cell: Cell, depth: number): void;
  /** The light arrived at a pine, a cabin or a snowman. */
  onVisit(cell: Cell): void;
  onSolved(): void;
}

export interface LightFlow {
  readonly tiles: readonly TileLight[];
  readonly current: Flow;
  /** True when the whole garden was woken at the end. */
  readonly everybody: boolean;
  /** Work out again where the light can go, after a tile was turned. */
  refresh(): void;
  /** Send a golden wave along these tiles, in seconds per tile. */
  wave(way: readonly number[], pace: number): void;
  /** Wake the whole garden from the gift outwards. */
  wakeAll(): void;
  update(dt: number, tiles: readonly TileMotion[]): void;
}

const TILES_PER_SECOND = 6.2;

export function createLightFlow(puzzle: Puzzle, events: FlowEvents): LightFlow {
  const tiles: TileLight[] = puzzle.cells.map(() => ({ walked: 0, entry: 4, power: 0, awake: 0, flash: 0 }));
  const greeted = new Set<number>();
  const reached = new Set<number>();
  let waves: { index: number; delay: number }[] = [];
  let current = flow(puzzle);
  let everybody = false;
  let solved = false;

  const localEntry = (cell: Cell): number => {
    const from = current.lit.get(cell.index)?.from ?? -1;
    return from < 0 ? 4 : Math.log2(turnMask(1 << from, -cell.turn));
  };

  const brighten = (cell: Cell, light: TileLight, dt: number, motion: TileMotion): void => {
    const lit = current.lit.get(cell.index);
    const source = lit && lit.before >= 0 ? tiles[lit.before]! : null;
    const fed = lit !== undefined && (!source || (source.walked >= 1 && source.power > 0.5));
    if (!lit || (light.walked > 0 && light.entry !== localEntry(cell))) {
      light.power = Math.max(0, light.power - dt * 7);
      if (light.power === 0) light.walked = 0;
      reached.delete(cell.index);
      return;
    }
    if (!fed || !motion.settled) return;
    if (light.walked === 0) light.entry = localEntry(cell);
    light.power = Math.min(1, light.power + dt * 9);
    light.walked = Math.min(1, light.walked + dt * TILES_PER_SECOND);
    if (light.walked < 0.5 || reached.has(cell.index)) return;
    reached.add(cell.index);
    events.onLantern(cell, lit.depth);
  };

  const wake = (cell: Cell, light: TileLight, dt: number): void => {
    const guide = current.visited.get(cell.index);
    const awake = everybody || (guide !== undefined && tiles[guide]!.walked >= 1);
    light.awake = clamp(light.awake + (awake ? dt * 2.2 : -dt * 3));
    if (awake && light.awake > 0.05 && !greeted.has(cell.index)) {
      greeted.add(cell.index);
      events.onVisit(cell);
    } else if (!awake) greeted.delete(cell.index);
  };

  return {
    tiles,
    get current() {
      return current;
    },
    get everybody() {
      return everybody;
    },
    refresh() {
      current = flow(puzzle);
    },
    wave(way, pace) {
      waves = way.map((index, step) => ({ index, delay: step * pace }));
    },
    wakeAll() {
      everybody = true;
    },
    update(dt, motions) {
      puzzle.cells.forEach((cell, index) => {
        const light = tiles[index]!;
        light.flash = Math.max(0, light.flash - dt * 2.6);
        if (isPath(cell.kind)) brighten(cell, light, dt, motions[index]!);
        else wake(cell, light, dt);
      });
      waves = waves.filter((entry) => {
        entry.delay -= dt;
        if (entry.delay > 0) return true;
        tiles[entry.index]!.flash = 1;
        motions[entry.index]!.hop(1.5);
        return false;
      });
      if (!solved && current.solved && tiles[puzzle.goal]!.walked >= 0.5) {
        solved = true;
        events.onSolved();
      }
    },
  };
}
