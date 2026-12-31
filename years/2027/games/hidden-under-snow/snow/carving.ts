import type { Terrain } from './terrain';

/** Pushed snow can pile up to this height; 1 is untouched snow. */
export const RIDGE = 1.62;
/** Distance between two brush prints, compared to the brush size, and the most that one print takes away. */
const SPACING = 0.28;
const BITE = 0.34;
/** Snow leaves until just outside the brush and piles up until further away. 1 is the edge of the brush. */
const REACH = 1.09;
const PILE = 1.5;

/** Move the brush, measured in cells. Returns how much snow gave way, about 1 for a full brush. */
export type Carve = (fromX: number, fromY: number, toX: number, toY: number, radius: number) => number;

/**
 * The brush itself. Its two loops run hundreds of times per second on small phones,
 * so they are written plainly: no helper functions inside, no new objects.
 */
export function createCarver(
  { cols, rows, lowest, rough }: Terrain,
  heights: Float32Array,
  touch: (left: number, top: number, right: number, bottom: number) => void,
): Carve {
  /** One print of the brush: snow leaves the middle. Returns how much. */
  const print = (x: number, y: number, r: number): number => {
    const left = Math.max(0, Math.ceil(x - r * REACH));
    const right = Math.min(cols, Math.floor(x + r * REACH) + 1);
    const top = Math.max(0, Math.ceil(y - r * REACH));
    const bottom = Math.min(rows, Math.floor(y + r * REACH) + 1);
    if (left >= right || top >= bottom) return 0;
    let moved = 0;
    for (let row = top; row < bottom; row += 1) {
      const dy = (row - y) / r;
      for (let i = row * cols + left, end = row * cols + right, dx = (left - x) / r; i < end; i += 1, dx += 1 / r) {
        const h = heights[i]!;
        if (h < 0.001) continue;
        const d = Math.sqrt(dx * dx + dy * dy) + rough[i]! * 0.17;
        if (d >= 1) continue;
        const edge = d < 0.64 ? 0 : (d - 0.64) / 0.36;
        const goal = Math.max(lowest[i]!, h * edge * edge * (3 - 2 * edge), h - BITE);
        moved += h - goal;
        heights[i] = goal;
      }
    }
    touch(left, top, right, bottom);
    return moved / (r * r);
  };

  /** The snow that left the middle piles up around the brush, most of it in front. */
  const pile = (x: number, y: number, dirX: number, dirY: number, r: number, amount: number): void => {
    const left = Math.max(0, Math.ceil(x - r * PILE));
    const right = Math.min(cols, Math.floor(x + r * PILE) + 1);
    const top = Math.max(0, Math.ceil(y - r * PILE));
    const bottom = Math.min(rows, Math.floor(y + r * PILE) + 1);
    if (left >= right || top >= bottom) return;
    for (let row = top; row < bottom; row += 1) {
      const dy = (row - y) / r;
      for (let i = row * cols + left, end = row * cols + right, dx = (left - x) / r; i < end; i += 1, dx += 1 / r) {
        const h = heights[i]!;
        if (h < 0.1 || h > RIDGE) continue;
        const far = Math.sqrt(dx * dx + dy * dy);
        const d = (far + rough[i]! * 0.17 - 0.94) * 2;
        if (d <= 0 || d >= 1) continue;
        const ahead = Math.max(0, (dx * dirX + dy * dirY) / far);
        const room = Math.min(1, (RIDGE - h) * 2) * Math.min(1, (h - 0.1) * 2.5);
        heights[i] = h + amount * 4 * d * (1 - d) * (0.4 + ahead * 0.7) * (0.75 + rough[i]!) * room;
      }
    }
    touch(left, top, right, bottom);
  };

  return (fromX, fromY, toX, toY, radius) => {
    const length = Math.hypot(toX - fromX, toY - fromY);
    const steps = Math.max(1, Math.round(length / (radius * SPACING)));
    const dirX = length > 0 ? (toX - fromX) / length : 0;
    const dirY = length > 0 ? (toY - fromY) / length : 0;
    let moved = 0;
    let waiting = 0;
    for (let step = 1; step <= steps; step += 1) {
      const x = fromX + ((toX - fromX) * step) / steps;
      const y = fromY + ((toY - fromY) * step) / steps;
      const share = print(x, y, radius);
      moved += share;
      waiting += share;
      // Every second print is enough for the ridges.
      if (waiting < 0.003 || (step % 2 === 1 && step < steps)) continue;
      pile(x, y, dirX, dirY, radius, waiting * 0.8);
      waiting = 0;
    }
    return (moved / steps) * 3.3;
  };
}
