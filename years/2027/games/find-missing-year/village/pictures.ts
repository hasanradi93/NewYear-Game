import type { AtlasFrames, SpriteLook } from '@shared/game-engine/atlas';
import { loadImage } from '@shared/game-engine/images';
import far from '../assets/far.webp';
import hill from '../assets/hill.webp';
import near from '../assets/near.webp';
import frames from '../assets/sprites.json';
import spritesUrl from '../assets/sprites.webp';
import left from '../assets/village-left.webp';
import right from '../assets/village-right.webp';

export type Sprite = Extract<keyof typeof frames, string>;
export type LayerName = 'far' | 'hill' | 'left' | 'right' | 'near';
type Picture = HTMLImageElement | ImageBitmap;

export interface Sprites {
  /** Draw a picture with its anchor on (x, y). */
  draw(ctx: CanvasRenderingContext2D, name: Sprite, x: number, y: number, look?: SpriteLook): void;
}

export interface Pictures {
  readonly layers: Readonly<Record<LayerName, Picture>>;
  readonly sprites: Sprites;
  /** Gives the memory back. The next game reads the pictures from the cache of the browser. */
  release(): void;
}

/** Sprites were rendered with this many picture pixels per metre. */
export const PIXELS_PER_METRE = 160;

/** Unpacks a picture beside the main thread, so the ticket keeps moving on slow phones. Old browsers take the usual way. */
async function unpack(url: string): Promise<Picture> {
  try {
    const answer = await fetch(url);
    if (answer.ok) return await createImageBitmap(await answer.blob());
  } catch {
    // The usual way below also tries again after a lost connection.
  }
  return loadImage(url);
}

/** Works like the shared atlas, but with a picture that is already unpacked. */
function createSprites(sheet: Picture): Sprites {
  const places: AtlasFrames = frames;
  return {
    draw(ctx, name, x, y, { scale = 1, stretchX = 1, stretchY = 1, turn = 0, alpha = 1, flip = false } = {}) {
      if (alpha <= 0 || scale === 0) return;
      const [fromX = 0, fromY = 0, width = 0, height = 0, anchorX = 0, anchorY = 0, detail = 1] = places[name] ?? [];
      ctx.save();
      ctx.translate(x, y);
      if (turn) ctx.rotate(turn);
      ctx.scale(((flip ? -scale : scale) * stretchX) / detail, (scale * stretchY) / detail);
      ctx.globalAlpha *= Math.min(1, alpha);
      ctx.drawImage(sheet, fromX, fromY, width, height, -anchorX, -anchorY, width, height);
      ctx.restore();
    },
  };
}

let loading: Promise<Pictures> | null = null;

async function load(): Promise<Pictures> {
  const all = await Promise.all([far, hill, left, right, near, spritesUrl].map(unpack));
  const [farAway, hills, west, east, bank, sheet] = all as [Picture, Picture, Picture, Picture, Picture, Picture];
  return {
    layers: { far: farAway, hill: hills, left: west, right: east, near: bank },
    sprites: createSprites(sheet),
    release() {
      loading = null;
      for (const picture of all) if ('close' in picture) picture.close();
    },
  };
}

/** Fetch everything side by side. Asking twice does not load twice. */
export function loadPictures(): Promise<Pictures> {
  loading ??= load().catch((error: unknown) => {
    loading = null;
    throw error;
  });
  return loading;
}
