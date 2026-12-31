import type { Viewport } from '@shared/game-engine/viewport';
import type { QualityTier } from '@shared/utilities/device';
import type { RandomSource } from '@shared/utilities/random';
import type { Layout } from '../story/layout';
import { createPaintedSky } from './painted-sky';
import { createSky, type Sky } from './sky';

/** The living sky. Without WebGL, or when the graphics chip gives up in the middle, a painted sky takes its place. */
export async function createNightSky(host: HTMLElement, quality: QualityTier, random: RandomSource, calm: boolean): Promise<Sky> {
  let size: [Viewport, Layout] | null = null;
  const paint = (): Sky => {
    const painted = createPaintedSky(host, quality, random, calm);
    if (size) painted.resize(...size);
    return painted;
  };
  const change = (): void => {
    sky.destroy();
    sky = paint();
  };
  let sky = await createSky(host, quality, random, calm, change).catch(paint);
  return {
    resize(view, layout) {
      size = [view, layout];
      sky.resize(view, layout);
    },
    render: (mood, dt) => sky.render(mood, dt),
    destroy: () => sky.destroy(),
  };
}
