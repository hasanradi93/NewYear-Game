import type { CellKind } from '../puzzle/puzzle';

/** Lamps of every tile: right, up, towards the player, size of the glow. See tools/modeling/models/box_tiles.py and box_garden.py. */
export const LANTERNS: Record<CellKind, readonly (readonly [number, number, number, number])[]> = {
  end: [],
  straight: [[0.3, 0.235, -0.02, 0.62]],
  curve: [[-0.15, 0.235, 0.15, 0.62]],
  tee: [[0.02, 0.235, 0.3, 0.62]],
  cross: [[-0.31, 0.235, 0.31, 0.5], [0.31, 0.235, -0.31, 0.5]],
  pine: [[0, 0.3, 0.3, 0.6], [0.05, 0.58, 0.16, 0.45], [0, 0.98, 0, 0.36]],
  grove: [[-0.17, 0.3, 0.12, 0.42], [0.2, 0.27, 0, 0.36]],
  bush: [],
  pond: [[-0.05, 0.08, 0, 0.6]],
  snowman: [[-0.31, 0.23, 0.2, 0.55]],
  cabin: [[0.11, 0.19, 0.18, 0.5], [0, 0.4, 0.18, 0.32], [0.33, 0.21, 0.26, 0.46]],
};
