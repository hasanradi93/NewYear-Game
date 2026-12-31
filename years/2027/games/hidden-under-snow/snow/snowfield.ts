import { clamp, smoothstep } from '@shared/utilities/math';
import { createCarver, RIDGE } from './carving';
import type { Layout } from '../world/layout';
import { createTerrain } from './terrain';

/** 0 is bare ground, 1 is untouched snow. No snow is ever higher than this. */
export const MAX_HEIGHT = 2;

/** A rectangle of cells. Right and bottom are not included. */
export interface CellBox {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface Mound {
  readonly x: number;
  readonly y: number;
  readonly radius: number;
  readonly height: number;
}

/** The snow as a map of heights. Everything that touches snow goes through here; drawing happens in snow-view. */
export interface Snowfield {
  readonly cols: number;
  readonly rows: number;
  /** Size of one cell in CSS pixels. */
  readonly cell: number;
  readonly heights: Float32Array;
  /** What changed since the last picture. The view empties it. */
  readonly changed: CellBox;
  /** Move the brush. Returns how much snow gave way, about 1 for a full brush. */
  wipe(fromX: number, fromY: number, toX: number, toY: number, radius: number): number;
  /** Raise (or with a negative height, lower) the untouched snow. Only before the game starts. */
  shape(mound: Mound): void;
  /** Throw the snow away from this place at once. */
  clear(x: number, y: number, radius: number, strength?: number): void;
  /** Lay a little snow down. */
  drop(x: number, y: number, radius: number, height: number): void;
  /** Height at a place on the screen. */
  at(x: number, y: number): number;
  /** Part of a round place that is free of snow, 0 to 1. */
  cleared(x: number, y: number, radius: number): number;
  /** Part of the snow that was taken away here since the beginning, 0 to 1. */
  wiped(x: number, y: number): number;
  /** Take away the same part everywhere, for example after the phone was turned. */
  adopt(wiped: (x: number, y: number) => number): void;
  touchAll(): void;
}

export function createSnowfield(layout: Layout, seed: number): Snowfield {
  const { field } = layout;
  const terrain = createTerrain(layout, seed);
  const { cols, rows, cell, base, lowest, rough } = terrain;
  const heights = new Float32Array(base);
  const changed: CellBox = { left: 0, top: 0, right: cols, bottom: rows };

  const touch = (left: number, top: number, right: number, bottom: number): void => {
    changed.left = Math.min(changed.left, left);
    changed.top = Math.min(changed.top, top);
    changed.right = Math.max(changed.right, right);
    changed.bottom = Math.max(changed.bottom, bottom);
  };

  const carve = createCarver(terrain, heights, touch);
  /** The same place counted in cells. */
  const col = (x: number): number => (x - field.left) / cell - 0.5;
  const row = (y: number): number => (y - field.top) / cell - 0.5;

  /** Visit the cells around a place. `far` is the distance, where 1 is the radius. */
  const around = (x: number, y: number, radius: number, visit: (i: number, far: number) => void): void => {
    const px = x - field.left;
    const py = y - field.top;
    const left = Math.max(0, Math.floor((px - radius) / cell));
    const right = Math.min(cols, Math.ceil((px + radius) / cell));
    const top = Math.max(0, Math.floor((py - radius) / cell));
    const bottom = Math.min(rows, Math.ceil((py + radius) / cell));
    if (left >= right || top >= bottom) return;
    for (let row = top; row < bottom; row += 1) {
      const dy = ((row + 0.5) * cell - py) / radius;
      for (let col = left; col < right; col += 1) {
        const dx = ((col + 0.5) * cell - px) / radius;
        const far = Math.sqrt(dx * dx + dy * dy);
        if (far < 1) visit(row * cols + col, far);
      }
    }
    touch(left, top, right, bottom);
  };

  const index = (x: number, y: number): number => {
    const col = clamp(Math.floor((x - field.left) / cell), 0, cols - 1);
    const row = clamp(Math.floor((y - field.top) / cell), 0, rows - 1);
    return row * cols + col;
  };

  return {
    cols, rows, cell, heights, changed,
    wipe: (fromX, fromY, toX, toY, radius) => carve(col(fromX), row(fromY), col(toX), row(toY), radius / cell),
    shape({ x, y, radius, height }) {
      around(x, y, radius, (i, far) => {
        const bell = (1 - far * far) ** 2;
        const next = height > 0 ? base[i]! + bell * height * smoothstep(0.3, 0.9, base[i]!) : base[i]! * (1 + clamp(bell * 1.5) * height);
        base[i] = clamp(next, lowest[i], RIDGE);
        heights[i] = base[i]!;
      });
    },
    clear(x, y, radius, strength = 1) {
      around(x, y, radius, (i, far) => {
        const d = far + rough[i]! * 0.22;
        heights[i] = Math.max(lowest[i]!, heights[i]! * (1 - strength * (1 - smoothstep(0.66, 1, d))));
      });
    },
    drop(x, y, radius, height) {
      around(x, y, radius, (i, far) => {
        heights[i] = Math.min(RIDGE, heights[i]! + height * (1 - far * far) * (1 + rough[i]!));
      });
    },
    at: (x, y) => heights[index(x, y)]!,
    wiped(x, y) {
      const here = index(x, y);
      if (base[here]! > 0.3) return 1 - Math.min(1, heights[here]! / base[here]!);
      // Where hardly any snow lay from the beginning, ask the snow around.
      let sum = 0;
      let count = 0;
      for (let i = 0; i < 8; i += 1) {
        const there = index(x + Math.cos(i * 0.785) * 27 * layout.size, y + Math.sin(i * 0.785) * 27 * layout.size);
        if (base[there]! <= 0.3) continue;
        sum += 1 - Math.min(1, heights[there]! / base[there]!);
        count += 1;
      }
      return count > 0 ? sum / count : 0;
    },
    cleared(x, y, radius) {
      let free = 0;
      let all = 0;
      const step = Math.max(cell, radius / 9);
      for (let oy = -radius; oy <= radius; oy += step) {
        for (let ox = -radius; ox <= radius; ox += step) {
          if (ox * ox + oy * oy > radius * radius) continue;
          all += 1;
          if (heights[index(x + ox, y + oy)]! < 0.3) free += 1;
        }
      }
      return free / all;
    },
    adopt(wiped) {
      for (let i = 0; i < heights.length; i += 1) {
        const gone = wiped(field.left + ((i % cols) + 0.5) * cell, field.top + (Math.floor(i / cols) + 0.5) * cell);
        heights[i] = Math.max(lowest[i]!, base[i]! * (1 - gone));
      }
      touch(0, 0, cols, rows);
    },
    touchAll: () => touch(0, 0, cols, rows),
  };
}
