import type { Diorama } from '../box/diorama';
import type { Garden } from '../garden/garden';
import { nextUseful, turnsLeft, type Cell } from '../puzzle/puzzle';

/** Seconds without a tap before the right tile shivers, and before the firefly comes. */
const PATIENT = { nudge: 10, firefly: 25 };
/** The first tap of the first garden: nobody should wonder what to do. */
const EAGER = { nudge: 3.2, firefly: 7 };
const AGAIN = 5;
/** So many turns that did not help call the firefly at once. */
const LOST = 3;

/** A friend who sees when somebody is stuck, and shows the next tile without solving anything. */
export interface Helper {
  begin(garden: Garden, eager: boolean): void;
  /** The fox walks now: nobody needs help. */
  rest(): void;
  turned(useful: boolean): void;
  update(dt: number): void;
}

export function createHelper(set: Diorama, onNudge: () => void, onFirefly: () => void): Helper {
  const { fox, firefly } = set;
  let garden: Garden | null = null;
  let patience = PATIENT;
  let quiet = 0;
  let nudgeAt = 0;
  let lost = 0;
  let shown: Cell | null = null;

  const home = (): void => {
    if (shown) firefly.leave(fox.lamp);
    shown = null;
  };

  return {
    begin(next, eager) {
      garden = next;
      patience = eager ? EAGER : PATIENT;
      quiet = lost = 0;
      nudgeAt = patience.nudge;
    },
    rest() {
      garden = null;
      home();
    },
    turned(useful) {
      if (useful) patience = PATIENT;
      quiet = 0;
      nudgeAt = patience.nudge;
      lost = useful ? 0 : lost + 1;
      if (shown && turnsLeft(shown) === 0) home();
    },
    update(dt) {
      if (!garden) return;
      quiet += dt;
      const cell = nextUseful(garden.puzzle);
      if (!cell) return;
      const [x, z] = [garden.x(cell.index), garden.z(cell.index)];
      if (shown && shown !== cell) home();
      if (!shown && !firefly.busy && (quiet > patience.firefly || lost >= LOST)) {
        shown = cell;
        lost = 0;
        firefly.visit(fox.lamp, garden.tile(cell), x, z);
        fox.mood.glance(x, z, 2.4);
        onFirefly();
      } else if (!shown && quiet > nudgeAt) {
        nudgeAt += AGAIN;
        garden.tile(cell).shiver();
        fox.mood.glance(x, z, 1.5);
        onNudge();
      }
    },
  };
}
