import { loadAtlas, type Atlas } from '@shared/game-engine/atlas';
import { loadImage } from '@shared/game-engine/images';
import groundUrl from '../assets/ground.webp';
import morningUrl from '../assets/morning.webp';
import frames from '../assets/snowman.json';
import spritesUrl from '../assets/snowman.webp';

export type Sprite = Extract<keyof typeof frames, string>;
export type Sprites = Atlas<Sprite>;

export interface Pictures {
  readonly morning: HTMLImageElement;
  readonly ground: HTMLImageElement;
  readonly sprites: Sprites;
}

/** Picture pixels per Blender unit, and CSS pixels per unit on a normal phone. */
export const PICTURE_UNIT = 150;
export const UNIT = 57;
/** Draw scale that turns picture pixels into CSS pixels at size 1. */
export const SPRITE = UNIT / PICTURE_UNIT;

let loading: Promise<Pictures> | null = null;

/** Fetch everything side by side. Asking twice does not load twice. */
export function loadPictures(): Promise<Pictures> {
  loading ??= Promise.all([loadImage(morningUrl), loadImage(groundUrl), loadAtlas(spritesUrl, frames)]).then(
    ([morning, ground, sprites]) => ({ morning, ground, sprites }),
    (error: unknown) => {
      loading = null;
      throw error;
    },
  );
  return loading;
}
