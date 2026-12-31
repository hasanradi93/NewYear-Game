import type { RandomSource } from '@shared/utilities/random';
import type { Vector3 } from 'three';
import { createPuzzle, type RoundPlan } from '../puzzle/generator';
import { createLayout, type Layout } from '../puzzle/layout';
import { createLightFlow, type FlowEvents, type LightFlow } from './light-flow';
import { LANTERNS } from './lanterns';
import type { Pools } from '../drawing/pools';
import { foxWay, isPath, type Cell, type Puzzle } from '../puzzle/puzzle';
import { GOLD, PALE, WHITE, type Sprites } from '../drawing/sprites';
import { createTileMotion, type TileMotion } from './tile-motion';

/** One round: the puzzle, where its tiles lie, how they move and how the light walks through them. */
export interface Garden {
  readonly puzzle: Puzzle;
  readonly tiles: readonly TileMotion[];
  readonly light: LightFlow;
  readonly layout: Layout;
  turnSideways(sideways: boolean): void;
  tile(cell: Cell): TileMotion;
  x(index: number): number;
  z(index: number): number;
  /** The tiles the fox will walk over. */
  way(): number[];
  /** Fold every tile in or out, one after another, starting near this tile. */
  fold(up: boolean, near: number, delay: number, pace: number): void;
  update(dt: number): void;
  /** Warm pools on the snow and a glow around every lamp that shines. */
  shine(time: number, pools: Pools, sprites: Sprites): void;
}

export interface GardenEvents extends FlowEvents {
  onLand(cell: Cell, speed: number): void;
}

export function createGarden(random: RandomSource, plan: RoundPlan, sideways: boolean, events: GardenEvents): Garden {
  const puzzle = createPuzzle(random, plan);
  const tiles = puzzle.cells.map((cell) => createTileMotion(cell, events.onLand));
  const light = createLightFlow(puzzle, events);
  let layout = createLayout(plan.columns, plan.rows, sideways);
  const cellAt = (index: number): Cell => puzzle.cells[index]!;

  return {
    puzzle,
    tiles,
    light,
    get layout() {
      return layout;
    },
    turnSideways(value) {
      layout = createLayout(plan.columns, plan.rows, value);
    },
    tile: (cell) => tiles[cell.index]!,
    x: (index) => layout.x(cellAt(index)),
    z: (index) => layout.z(cellAt(index)),
    way: () => foxWay(puzzle, light.current),
    fold(up, near, delay, pace) {
      const [column, row] = [cellAt(near).column, cellAt(near).row];
      for (const tile of tiles) tile.fold(up, delay + Math.hypot(tile.cell.column - column, tile.cell.row - row) * pace);
    },
    update(dt) {
      for (const tile of tiles) tile.update(dt);
      light.update(dt, tiles);
    },
    shine(time, pools, sprites) {
      tiles.forEach((tile, index) => {
        const { cell } = tile;
        const { walked, power, awake, flash } = light.tiles[index]!;
        const lit = isPath(cell.kind) ? Math.min(1, walked * 1.4) * power : awake;
        if (lit <= 0.01 || tile.rise < 0.5) return;
        const [x, z] = [layout.x(cell), layout.z(cell)];
        const flicker = 0.93 + 0.07 * Math.sin(time * 6.3 + index * 2.1) + flash * 0.6;
        const path = isPath(cell.kind);
        pools.add(x, z, path ? 1.35 : 1.15, lit * (path ? 0.62 : 0.42) * flicker);
        if (path) sprites.add('glow', x, 0.05, z, 1.5, GOLD, lit * (0.07 + flash * 0.3));
        const a = path ? tile.angle + (layout.quarter * Math.PI) / 2 : 0;
        const [c, s] = [Math.cos(a), Math.sin(a)];
        for (const [lx, ly, lz, size] of LANTERNS[cell.kind]) {
          const [wx, wz] = [x + lx * c - lz * s, z + lx * s + lz * c];
          sprites.add('glow', wx, ly + tile.height, wz, size * 1.3 * flicker, GOLD, lit * 0.36);
          sprites.add('glow', wx, ly + tile.height, wz, size * 0.36, PALE, lit * 0.34);
        }
        if (cell.kind === 'cabin') smoke(sprites, x, z, time, lit);
      });
    },
  };
}

/** Somebody is at home: little clouds rise from the chimney. */
function smoke(sprites: Sprites, x: number, z: number, time: number, power: number): void {
  for (let i = 0; i < 4; i += 1) {
    const t = (time * 0.3 + i / 4) % 1;
    sprites.add('snow', x + 0.15 + Math.sin(t * 5 + i) * 0.04 + t * 0.1, 0.72 + t * 0.6, z - 0.14, 0.11 + t * 0.2, WHITE, power * 0.55 * Math.sin(t * Math.PI), 0.3);
  }
}

/** Turn a place in the box together with the garden, when the phone is turned. */
export const quarterTurn = (sideways: boolean) => (place: Vector3): void => {
  if (sideways) place.set(-place.z, place.y, place.x);
  else place.set(place.z, place.y, -place.x);
};
