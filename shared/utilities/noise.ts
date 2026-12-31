/** Smooth random hills. The same place always gives the same height, between 0 and 1. */
export type Noise = (x: number, y: number) => number;

export function createNoise(seed: number): Noise {
  const corner = (x: number, y: number): number => {
    let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1274126177);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 2 ** 32;
  };
  return (x, y) => {
    const left = Math.floor(x);
    const top = Math.floor(y);
    const u = x - left;
    const v = y - top;
    const s = u * u * (3 - 2 * u);
    const t = v * v * (3 - 2 * v);
    const upper = corner(left, top) * (1 - s) + corner(left + 1, top) * s;
    const lower = corner(left, top + 1) * (1 - s) + corner(left + 1, top + 1) * s;
    return upper * (1 - t) + lower * t;
  };
}
