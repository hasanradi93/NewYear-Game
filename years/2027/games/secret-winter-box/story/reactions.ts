import type { Diorama } from '../box/diorama';
import type { FoxEvents } from '../fox/fox';
import type { Garden, GardenEvents } from '../garden/garden';
import type { Cell, DecorKind } from '../puzzle/puzzle';
import type { Sounds } from './sounds';

/** Snow and sounds under the paws of the fox. */
export function foxReactions(set: () => Diorama, sounds: Sounds): FoxEvents {
  return {
    onStep(place) {
      set().dust.puff(place.x, 0.05, place.z, 3, 0.4);
      sounds.step(place.x / 3);
    },
    onLand(place, speed) {
      set().dust.puff(place.x, 0.06, place.z, speed > 2 ? 14 : 5, 0.35 * speed);
      if (speed > 2) sounds.clunk(3, place.x / 3);
    },
  };
}

/** What one sees and hears when tiles land, lanterns light up and friends wake up. */
export function gardenReactions(set: Diorama, sounds: Sounds, garden: () => Garden, onSolved: () => void): GardenEvents {
  const { dust, gift } = set;
  const spot = (cell: Cell): [number, number] => [garden().x(cell.index), garden().z(cell.index)];
  return {
    onLand(cell, speed) {
      const [x, z] = spot(cell);
      dust.puff(x, 0.05, z, speed > 2 ? 11 : 5, speed * 0.36);
      sounds.clunk(speed, x / 3);
    },
    onLantern(cell, depth) {
      if (depth === 0) return;
      const [x, z] = spot(cell);
      sounds.lantern(depth, x / 3);
      dust.sparks(x, 0.25, z, 5, 0.8);
      if (cell.index === garden().puzzle.goal) gift.wiggle(0.6);
    },
    onVisit(cell) {
      const [x, z] = spot(cell);
      garden().tile(cell).hop(1.6);
      dust.sparks(x, 0.5, z, 6, 0.9);
      if (!garden().light.everybody) sounds.friend(cell.kind as DecorKind, x / 3);
    },
    onSolved,
  };
}
