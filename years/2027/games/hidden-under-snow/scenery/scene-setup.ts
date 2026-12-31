import type { Viewport } from '@shared/game-engine/viewport';
import { createBreather } from '@shared/utilities/timing';
import { arrange } from '../world/layout';
import { moveSnow } from '../snow/move-snow';
import type { Scenery } from './scenery';
import { castShadows, type Shadows } from './shadows';
import type { SnowView } from '../snow/snow-view';
import { createSnowfield } from '../snow/snowfield';
import { placeThings, type Hidden } from '../search/things';
import type { World } from '../world/world';

/** Puts everything in its place for the size of the screen. */
export interface SceneSetup {
  /** The first time, in small portions, so the page behind never stands still. */
  first(view: Viewport): Promise<void>;
  /** The screen has another size. With `started` all wiped places come along. */
  again(view: Viewport, started: boolean): void;
}

const sizeOf = (view: Viewport): string => [view.width, view.height, view.scale, view.safeTop, view.safeBottom].join(' ');

export function createSceneSetup(world: World, things: readonly Hidden[], scenery: Scenery, snow: SnowView, seed: number): SceneSetup {
  let known = '';
  let shadows: Shadows | null = null;

  const hide = (): void => {
    for (const mound of placeThings(things, world.layout)) world.field.shape(mound);
    world.snowman.place(world.layout);
  };
  const shade = (): void => { shadows = castShadows(world.layout); };
  const paint = (view: Viewport): void => { if (shadows) scenery.arrange(world.layout, view, shadows); };
  const cover = (view: Viewport): void => { if (shadows) snow.show(world.field, world.layout, shadows, view.scale); };

  return {
    async first(view) {
      known = sizeOf(view);
      const now = { ...view };
      const breathe = createBreather();
      for (const step of [hide, shade, paint]) {
        step(now);
        await breathe();
      }
      await snow.ready;
      cover(now);
      await breathe();
    },
    again(view, started) {
      // The browser also reports the size that is already known.
      if (sizeOf(view) === known) return;
      known = sizeOf(view);
      const before = { layout: world.layout, field: world.field, places: things.map(({ x, y }) => ({ x, y })) };
      world.layout = arrange(view);
      world.field = createSnowfield(world.layout, seed);
      hide();
      if (started) moveSnow(before, world, things);
      shade();
      paint(view);
      cover(view);
      world.crumbs.clear();
    },
  };
}
