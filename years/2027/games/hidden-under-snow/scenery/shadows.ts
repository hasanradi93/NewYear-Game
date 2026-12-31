import { clamp, smoothstep } from '@shared/utilities/math';
import type { Layout } from '../world/layout';

/** A small map of the morning light over the snow: 255 is full sun, 0 is deep shadow. */
export interface Shadows {
  readonly cols: number;
  readonly rows: number;
  readonly light: Uint8Array;
}

/** The sun is low on the left, so shadows run to the right and a little down. */
const ALONG = { x: 0.902, y: 0.431 };
const COLS = 144;

/** Tips of fir tree shadows as parts of the snow field, their length and width at size 1. */
const TREES_TALL = [[0.60, 0.40, 300, 0.20], [0.30, 0.30, 220, 0.17], [0.93, 0.80, 470, 0.17], [0.36, 0.97, 260, 0.21]] as const;
const TREES_WIDE = [[0.55, 0.62, 330, 0.18], [0.74, 0.44, 300, 0.17], [0.97, 0.80, 420, 0.17], [0.70, 1.02, 300, 0.19]] as const;

/** Average with the neighbours, so no edge shows the coarse cells of the map. */
function soften(map: Float32Array, rows: number): Float32Array {
  let from = map;
  for (const step of [1, COLS, 1, COLS]) {
    const next = new Float32Array(from.length);
    for (let i = 0; i < from.length; i += 1) {
      const middle = from[i]!;
      const inRow = step === COLS || (i % COLS > 0 && i % COLS < COLS - 1);
      const before = inRow ? from[i - step] ?? middle : middle;
      const after = inRow ? from[i + step] ?? middle : middle;
      next[i] = (before + middle * 1.4 + after) / 3.4;
    }
    from = next;
  }
  return from.subarray(0, COLS * rows);
}

export function castShadows({ field, snowman, size, wide }: Layout): Shadows {
  const rows = Math.max(8, Math.round((COLS * field.height) / field.width));
  const darkness = new Float32Array(COLS * rows);
  const trees = wide ? TREES_WIDE : TREES_TALL;

  /** How much shadow a fir tree throws here. Branches make the edge step like a saw. */
  const tree = (x: number, y: number, [tipX, tipY, length, slim]: (typeof trees)[number]): number => {
    const dx = (tipX * field.width - x) / size;
    const dy = (tipY * field.height - y) / size;
    const back = dx * ALONG.x + dy * ALONG.y;
    if (back < -14 || back > length) return 0;
    const side = Math.abs(dy * ALONG.x - dx * ALONG.y);
    const tier = (back / 62) % 1;
    const branch = smoothstep(0, 0.78, tier) * (1 - smoothstep(0.86, 1, tier));
    const half = back * slim * (0.80 + 0.34 * branch);
    // Far from the tree the edge of a shadow is softer.
    const soft = 9 + (1 - back / length) * 9;
    return smoothstep(-soft, soft, half - side) * smoothstep(-14, 26, back);
  };

  const ball = (x: number, y: number, height: number, radius: number): number => {
    const { size: s } = snowman;
    const cx = snowman.x - field.left + ALONG.x * height * s * 1.35;
    const cy = snowman.y - field.top + ALONG.y * height * s * 1.35 - 6 * s;
    const along = ((x - cx) * ALONG.x + (y - cy) * ALONG.y) / (radius * s * 1.5);
    const across = ((y - cy) * ALONG.x - (x - cx) * ALONG.y) / (radius * s * 0.72);
    return 1 - smoothstep(0.80, 1.18, Math.hypot(along, across));
  };

  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      const x = ((col + 0.5) / COLS) * field.width;
      const y = ((row + 0.5) / rows) * field.height;
      let dark = Math.max(ball(x, y, 58, 70), ball(x, y, 160, 56));
      for (const one of trees) dark = Math.max(dark, tree(x, y, one) * 0.86);
      darkness[row * COLS + col] = clamp(dark);
    }
  }
  return { cols: COLS, rows, light: Uint8Array.from(soften(darkness, rows), (dark) => 255 * (1 - dark)) };
}

/** The same shadows as a picture that is multiplied onto the bare ground. */
export function paintShadows({ cols, rows, light }: Shadows): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = cols;
  canvas.height = rows;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  const picture = ctx.createImageData(cols, rows);
  light.forEach((value, i) => {
    const dark = 1 - value / 255;
    picture.data[i * 4] = 255 - dark * 150;
    picture.data[i * 4 + 1] = 255 - dark * 122;
    picture.data[i * 4 + 2] = 255 - dark * 34;
    picture.data[i * 4 + 3] = 255;
  });
  ctx.putImageData(picture, 0, 0);
  return canvas;
}
