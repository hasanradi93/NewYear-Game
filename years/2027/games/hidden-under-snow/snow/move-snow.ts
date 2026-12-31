import { smoothstep } from '@shared/utilities/math';
import type { Layout } from '../world/layout';
import type { Snowfield } from './snowfield';
import type { Hidden } from '../search/things';
import type { Place, World } from '../world/world';

interface Before {
  readonly layout: Layout;
  readonly field: Snowfield;
  readonly places: readonly Place[];
}

/** The screen has a new size: wiped places move to the new snow, so nobody loses progress. */
export function moveSnow({ layout: old, field, places }: Before, { layout, field: fresh }: World, things: readonly Hidden[]): void {
  if (old.wide === layout.wide) {
    const from = old.play;
    const to = layout.play;
    fresh.adopt((x, y) => field.wiped(from.left + ((x - to.left) / to.width) * from.width, from.top + ((y - to.top) / to.height) * from.height));
    return;
  }
  // A turned phone sorts the hiding places differently, so every place takes a round piece of its own snow along.
  const reach = 58 * layout.size;
  const ratio = old.size / layout.size;
  fresh.adopt((x, y) => {
    let gone = 0;
    for (let i = 0; i < things.length; i += 1) {
      const dx = x - things[i]!.x;
      const dy = y - things[i]!.y;
      const distance = Math.hypot(dx, dy);
      if (distance >= reach) continue;
      const place = places[i]!;
      gone = Math.max(gone, field.wiped(place.x + dx * ratio, place.y + dy * ratio) * (1 - smoothstep(0.72, 1, distance / reach)));
    }
    return gone;
  });
}
