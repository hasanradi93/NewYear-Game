import { easeOutBack } from '@shared/animations/easing';
import { clamp } from '@shared/utilities/math';
import type { Cell } from '../puzzle/puzzle';

const QUARTER = Math.PI / 2;
const GRAVITY = 21;

/** How one tile moves: it jumps, turns with a little overshoot, lands with a clunk and settles. */
export interface TileMotion {
  readonly cell: Cell;
  /** Radians, clockwise from above. */
  readonly angle: number;
  readonly height: number;
  /** Stretch upwards, negative is a squash. */
  readonly squash: number;
  /** 0 is folded away below the garden, 1 is in place. */
  readonly rise: number;
  readonly highlight: number;
  /** False while the tile is still turning. */
  readonly settled: boolean;
  hop(power: number): void;
  /** Look around left and right without turning, to say "me!" */
  shiver(): void;
  /** Lean a little clockwise, 0 to 1, to show what a tap would do. */
  lean(amount: number): void;
  glow(amount: number): void;
  /** Fold in (up) or out after some seconds. */
  fold(up: boolean, delay: number): void;
  /** Snap to the current turn of the cell. */
  reset(up: boolean): void;
  update(dt: number): void;
}

export function createTileMotion(cell: Cell, onLand: (cell: Cell, speed: number) => void): TileMotion {
  let angle = cell.turn * QUARTER;
  let spin = 0;
  let height = 0;
  let speed = 0;
  let squash = 0;
  let squeeze = 0;
  let shiver = 0;
  let lean = 0;
  let highlight = 0;
  let wanted = 0;
  let rise = 0;
  let folding = 0;
  let wait = 0;
  let airborne = false;

  return {
    cell,
    get angle() {
      return angle + Math.sin(shiver * 34) * 0.13 * clamp(shiver * 2.4);
    },
    get height() {
      return height + Math.abs(Math.sin(shiver * 17)) * 0.035 * clamp(shiver * 2);
    },
    get squash() {
      return squash;
    },
    get rise() {
      return folding >= 0 ? easeOutBack(clamp(rise)) : clamp(rise);
    },
    get highlight() {
      return highlight;
    },
    get settled() {
      return Math.abs(cell.turn * QUARTER - angle) < 0.4 && rise > 0.9;
    },
    hop(power) {
      speed = Math.max(speed, 0) * 0.3 + power;
      airborne = true;
      squeeze += power * 1.4;
    },
    shiver() {
      shiver = 0.7;
    },
    lean(amount) {
      lean = amount;
    },
    glow(amount) {
      wanted = amount;
    },
    fold(up, delay) {
      folding = up ? 1 : -1;
      wait = delay;
    },
    reset(up) {
      angle = cell.turn * QUARTER;
      spin = height = speed = squash = squeeze = shiver = 0;
      airborne = false;
      folding = 0;
      rise = up ? 1 : 0;
    },
    update(dt) {
      wait -= dt;
      if (wait <= 0 && folding !== 0) rise = clamp(rise + (folding * dt) / (folding > 0 ? 0.62 : 0.34));
      highlight += (wanted - highlight) * Math.min(1, dt * 12);
      shiver = Math.max(0, shiver - dt);
      const goal = (cell.turn + lean) * QUARTER;
      // Two small steps keep the spring calm on slow phones.
      for (let i = 0; i < 2; i += 1) {
        const step = dt / 2;
        spin += ((goal - angle) * 330 - spin * 23) * step;
        angle += spin * step;
        squeeze += (-squash * 420 - squeeze * 19) * step;
        squash += squeeze * step;
      }
      if (!airborne) return;
      speed -= GRAVITY * dt;
      height += speed * dt;
      if (height > 0) return;
      height = 0;
      const impact = -speed;
      speed = 0;
      airborne = false;
      squeeze -= Math.min(3.4, impact * 1.5);
      onLand(cell, impact);
    },
  };
}
