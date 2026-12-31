import { createNoise } from '@shared/utilities/noise';
import { smoothstep } from '@shared/utilities/math';
import type { Layout } from '../world/layout';

/** The snow as it fell in the night, before anybody touched it. */
export interface Terrain {
  readonly cols: number;
  readonly rows: number;
  /** Size of one cell in CSS pixels. */
  readonly cell: number;
  readonly base: Float32Array;
  /** Snow that always stays, so the upper edge never breaks. */
  readonly lowest: Float32Array;
  /** Makes edges crumbly instead of perfectly round, -0.5 to 0.5. */
  readonly rough: Float32Array;
}

export function createTerrain({ field, brush, size, crest }: Layout, seed: number): Terrain {
  const cell = Math.max(1.9, brush / 17);
  const cols = Math.ceil(field.width / cell);
  const rows = Math.ceil(field.height / cell);
  const base = new Float32Array(cols * rows);
  const lowest = new Float32Array(cols * rows);
  const rough = new Float32Array(cols * rows);
  const noise = createNoise(seed);

  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const i = row * cols + col;
      const x = ((col + 0.5) * cell) / size;
      const y = ((row + 0.5) * cell) / size;
      const below = (field.top + (row + 0.5) * cell - crest(field.left + (col + 0.5) * cell)) / size;
      const hills = noise(x / 118, y / 78) * 0.66 + noise(x / 54 + 9, y / 40) * 0.3 + noise(x / 11, y / 10 + 5) * 0.04;
      base[i] = smoothstep(-3, 30, below) * (0.6 + hills * 0.8);
      lowest[i] = base[i]! * (1 - smoothstep(20, 46, below));
      rough[i] = noise(x / 11, y / 11) * 0.62 + noise(x / 4.6, y / 4.6 + 7) * 0.38 - 0.5;
    }
  }
  return { cols, rows, cell, base, lowest, rough };
}
