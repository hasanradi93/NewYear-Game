import { mark, type MarkName } from '../village/places';

/** An edge behind which a mouse fits. */
export interface Hideout {
  x: number;
  y: number;
  /** Village units per metre, so mice far away are smaller. */
  size: number;
  /** On open snow the mouse digs its own little hole. */
  heap: boolean;
}

/** The line in the snow where mice run. Everything above it is a roof or a wall. */
export const GROUND = 640;

const behind = (name: MarkName, right = 0, down = 0, heap = false): Hideout => {
  const { x, y, size } = mark(name);
  return { x: x + right * size, y: y + down * size, size: size * 0.88, heap };
};

/** Everywhere a thief may look out for the player. Distances are in metres. */
export const hideouts: readonly Hideout[] = [
  behind('station', 1.1, 0.25, true),
  behind('swan', 1.0, 0.95, true),
  behind('bench_seat', 0, -0.02),
  behind('awning', 0.3, -0.02),
  behind('awning', -0.75, -0.02),
  behind('mailbox', -0.75, 0.2, true),
  behind('tower_board', -0.62, -0.5),
  behind('tower_board', 0.62, -0.5),
  behind('tower_ledge_left', 0.1, 0.0),
  behind('tower_ledge_right', -0.1, 0.0),
  behind('tower_door', -1.12, 0.22, true),
  behind('gifts', 0.75, 0.25, true),
  behind('mustard_ridge', -0.15, 0.1, true),
  behind('signpost', -0.95, 0.2, true),
  behind('snowman', 0.95, 0.25, true),
  behind('cabin_roof', 0.1, 0.05, true),
  behind('oak_swing', 0.4, 2.35, true),
  behind('sled', -1.15, 0.22, true),
];

/** Where the mice celebrate when the year is complete. */
export const partyPlaces: readonly (Hideout & { flag?: boolean })[] = [
  { ...behind('tower_ledge_left', 0.12), size: mark('tower_ledge_left').size * 0.8 },
  { ...behind('tower_ledge_right', -0.12), size: mark('tower_ledge_right').size * 0.8, flag: true },
  behind('tower_door', -1.12, 0.3),
  behind('tower_door', 0, 0.42),
  behind('tower_door', 1.7, 0.3),
];
