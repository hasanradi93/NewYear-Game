import { loadImage } from './images';

/** left, top, width, height, anchor x, anchor y, detail (made by tools/art/pack-sprites.mjs). */
export type AtlasFrames = Record<string, readonly number[]>;

export interface SpriteLook {
  /** 1 draws one picture pixel per CSS pixel. */
  scale?: number;
  /** Stretch or squash on one axis, handy for bouncy movement. */
  stretchX?: number;
  stretchY?: number;
  /** Radians, around the anchor. */
  turn?: number;
  alpha?: number;
  flip?: boolean;
}

export interface Atlas<Name extends string = string> {
  readonly image: HTMLImageElement;
  /** Draw a picture with its anchor on (x, y). */
  draw(ctx: CanvasRenderingContext2D, name: Name, x: number, y: number, look?: SpriteLook): void;
  /** Size in pixels at scale 1, and where the anchor is inside it. */
  size(name: Name): { width: number; height: number; anchorX: number; anchorY: number };
}

export async function loadAtlas<Frames extends AtlasFrames>(url: string, frames: Frames): Promise<Atlas<Extract<keyof Frames, string>>> {
  type Name = Extract<keyof Frames, string>;
  const image = await loadImage(url);

  const frame = (name: Name): [number, number, number, number, number, number, number] => {
    const found = frames[name];
    if (!found) throw new Error(`Unknown picture: ${name}`);
    const [left = 0, top = 0, width = 0, height = 0, anchorX = 0, anchorY = 0, detail = 1] = found;
    return [left, top, width, height, anchorX, anchorY, detail];
  };

  return {
    image,
    draw(ctx, name, x, y, look = {}) {
      const [left, top, width, height, anchorX, anchorY, detail] = frame(name);
      const { scale = 1, stretchX = 1, stretchY = 1, turn = 0, alpha = 1, flip = false } = look;
      if (alpha <= 0 || scale === 0) return;
      ctx.save();
      ctx.translate(x, y);
      if (turn) ctx.rotate(turn);
      ctx.scale(((flip ? -scale : scale) * stretchX) / detail, (scale * stretchY) / detail);
      ctx.globalAlpha *= Math.min(1, alpha);
      ctx.drawImage(image, left, top, width, height, -anchorX, -anchorY, width, height);
      ctx.restore();
    },
    size(name) {
      const [, , width, height, anchorX, anchorY, detail] = frame(name);
      return { width: width / detail, height: height / detail, anchorX: anchorX / detail, anchorY: anchorY / detail };
    },
  };
}
