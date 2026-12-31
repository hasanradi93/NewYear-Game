/** Side of the picture in pixels. A power of two, so it repeats without a seam. */
const SIZE = 256;
const LAST = SIZE * SIZE - 1;

/** Random spots, made softer by averaging with the neighbours. Opposite edges fit together. */
function soft(reach: number, contrast: number): Float32Array {
  let map = new Float32Array(SIZE * SIZE);
  for (let i = 0; i <= LAST; i += 1) map[i] = Math.random();
  // First along the rows, then along the columns, each twice.
  for (const step of [1, SIZE, 1, SIZE]) {
    const next = new Float32Array(SIZE * SIZE);
    for (let i = 0; i <= LAST; i += 1) {
      let sum = 0;
      for (let k = -reach; k <= reach; k += 1) sum += map[(i + k * step) & LAST]!;
      next[i] = sum / (reach * 2 + 1);
    }
    map = next;
  }
  for (let i = 0; i <= LAST; i += 1) map[i] = Math.min(1, Math.max(0, (map[i]! - 0.5) * contrast + 0.5));
  return map;
}

/**
 * A small repeating picture with four kinds of roughness, one in each colour:
 * red and green are tiny bumps, blue holds bright ice crystals, alpha is soft crumbs.
 */
export function createGrain(): { size: number; data: Uint8Array } {
  const data = new Uint8Array(SIZE * SIZE * 4);
  const across = soft(1, 2.6);
  const down = soft(1, 2.6);
  const crumbs = soft(3, 7);
  for (let i = 0; i <= LAST; i += 1) {
    data[i * 4] = across[i]! * 255;
    data[i * 4 + 1] = down[i]! * 255;
    data[i * 4 + 3] = crumbs[i]! * 255;
  }
  for (let i = 0; i < SIZE * 2.4; i += 1) {
    const at = Math.floor(Math.random() * SIZE * SIZE) * 4 + 2;
    data[at] = 120 + Math.random() * 135;
  }
  return { size: SIZE, data };
}
