import type { Viewport } from '@shared/game-engine/viewport';
import { clamp, lerp, smoothstep } from '@shared/utilities/math';

export interface Area {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

/** Where everything stands. All numbers are CSS pixels. */
export interface Layout {
  readonly width: number;
  readonly height: number;
  /** The snowman stands beside the snow instead of above it. */
  readonly wide: boolean;
  /** Where his feet are, and his size, where 1 is a normal phone. */
  readonly snowman: { readonly x: number; readonly y: number; readonly size: number };
  /** The snow covers this area. */
  readonly field: Area;
  /** Things hide only inside this area, away from buttons and screen edges. */
  readonly play: Area;
  /** Size of the brush and of hidden things, where 1 is a normal phone. */
  readonly size: number;
  readonly brush: number;
  /** Upper edge of the snow at this x. */
  crest(x: number): number;
}

/** Room for the buttons and lights above, and for the help line below. */
const TOP = 74;
const BOTTOM = 90;
/** Height of the snowman with his hat, at size 1. */
export const SNOWMAN_HEIGHT = 236;

export function arrange(view: Viewport): Layout {
  const { width, height } = view;
  const top = TOP + view.safeTop;
  const bottom = height - BOTTOM - view.safeBottom;
  const wide = width > height * 1.12;

  if (wide) {
    const low = height * 0.86;
    const high = clamp(height * 0.27, top + 14, height * 0.4);
    const size = clamp((low - top) / SNOWMAN_HEIGHT, 0.6, (width * 0.272) / 170);
    const from = width * 0.23;
    const to = width * 0.43;
    const wave = height * 0.016;
    const crest = (x: number): number => lerp(low, high, smoothstep(from, to, x)) + Math.sin(x / (width * 0.07) + 1) * wave;
    const left = width * 0.365;
    const play = { left, top: high + 26, width: width * 0.975 - left, height: Math.max(bottom, high + 180) - high - 26 };
    const things = Math.min(play.width / 5 / 104, play.height / 2 / 90);
    return {
      width, height, wide, crest, play,
      snowman: { x: width * 0.176, y: low + 12 * size, size },
      field: { left: 0, top: high - 34, width, height: height - high + 34 },
      size: things,
      brush: 33 * clamp(things, 0.95, 2.4),
    };
  }

  const line = Math.round(clamp(height * 0.425, 200, height - 300));
  const wave = height * 0.009;
  const crest = (x: number): number =>
    line + Math.sin(x / (width * 0.13) + 0.6) * wave - Math.cos((x / width - 0.5) * 5) * wave * 1.6;
  const size = clamp((line + 8 - top) / SNOWMAN_HEIGHT, 0.5, (width * 0.7) / 200);
  const play = { left: width * 0.03, top: line + 24, width: width * 0.94, height: bottom - line - 24 };
  const things = Math.min(play.width / 3 / 122, play.height / 3 / 106);
  return {
    width, height, wide, crest, play,
    snowman: { x: width * 0.5, y: line + 14 * size, size },
    field: { left: 0, top: line - 44, width, height: height - line + 44 },
    size: things,
    brush: 34 * clamp(things, 0.8, 2.4),
  };
}
