import { loadAtlas, type Atlas } from '@shared/game-engine/atlas';
import landscapeAurora from '../assets/landscape-aurora.json';
import landscapeAuroraImage from '../assets/landscape-aurora.webp';
import landscapeFire from '../assets/landscape-fire.json';
import landscapeFireImage from '../assets/landscape-fire.webp';
import landscapeMoon from '../assets/landscape-moon.json';
import landscapeMoonImage from '../assets/landscape-moon.webp';
import portraitAurora from '../assets/portrait-aurora.json';
import portraitAuroraImage from '../assets/portrait-aurora.webp';
import portraitFire from '../assets/portrait-fire.json';
import portraitFireImage from '../assets/portrait-fire.webp';
import portraitMoon from '../assets/portrait-moon.json';
import portraitMoonImage from '../assets/portrait-moon.webp';
import type { LandView } from '../story/layout';

export type Part = keyof typeof portraitMoon;

/** The same pictures in three lights. Fire and aurora hold only the light they add. */
export interface LandArt {
  readonly view: LandView;
  readonly moon: Atlas<Part>;
  readonly fire: Atlas<Part>;
  readonly aurora: Atlas<Part>;
}

type Source = [url: string, frames: typeof portraitMoon];

const load = async (view: LandView, ...sources: [Source, Source, Source]): Promise<LandArt> => {
  const [moon, fire, aurora] = await Promise.all([loadAtlas(...sources[0]), loadAtlas(...sources[1]), loadAtlas(...sources[2])]);
  return { view, moon, fire, aurora };
};

const LOADERS: Record<LandView, () => Promise<LandArt>> = {
  portrait: () => load('portrait', [portraitMoonImage, portraitMoon], [portraitFireImage, portraitFire], [portraitAuroraImage, portraitAurora]),
  landscape: () => load('landscape', [landscapeMoonImage, landscapeMoon], [landscapeFireImage, landscapeFire], [landscapeAuroraImage, landscapeAurora]),
};

const known = new Map<LandView, Promise<LandArt>>();

/** Load the land for this shape of screen. A picture that failed to load can be asked for again. */
export function loadLandArt(view: LandView): Promise<LandArt> {
  const ready = known.get(view);
  if (ready) return ready;
  const next = LOADERS[view]();
  known.set(view, next);
  next.catch(() => known.delete(view));
  return next;
}
