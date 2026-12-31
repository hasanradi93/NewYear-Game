import type { Viewport } from '@shared/game-engine/viewport';
import type { Point } from '../drawing/lines';

export type LandView = 'portrait' | 'landscape';

/** Sizes inside the two pictures of the land, in picture pixels. The sky is free above `free`, measured from the bottom. */
const LAND = {
  portrait: { width: 1000, free: 610, hill: 372 },
  landscape: { width: 1800, free: 318, hill: 150 },
} as const;

/** Where everything is on this screen. Made again whenever the size changes. */
export interface Layout {
  readonly width: number;
  readonly height: number;
  readonly view: LandView;
  /** Middle of the picture the player draws, and half of its size. */
  readonly x: number;
  readonly y: number;
  readonly size: number;
  /** The sky turns like a wheel. This is the distance from the picture down to the middle of the wheel. */
  readonly radius: number;
  /** The angle between two pictures on the wheel. */
  readonly step: number;
  /** Middle and size of the number 2027 in the end. */
  readonly yearY: number;
  readonly yearSize: number;
  /** Top of the snowy hill. */
  readonly ground: number;
  /** Screen pixels per pixel of the land picture. */
  readonly landScale: number;
  /** Bottom of the land picture. On low screens some of the snow is below the edge. */
  readonly landBottom: number;
}

/** Room for the lights at the top. */
const TOP = { portrait: 66, landscape: 56 } as const;

export const viewOf = (width: number, height: number): LandView => (height > width * 1.05 ? 'portrait' : 'landscape');

export function createLayout({ width, height, safeTop }: Viewport): Layout {
  const view = viewOf(width, height);
  const land = LAND[view];
  const landScale = width / land.width;
  const landBottom = height + (view === 'landscape' && height < 520 ? 48 * landScale : 0);
  const ground = landBottom - land.hill * landScale;
  const top = TOP[view] + safeTop * 0.7;
  const room = landBottom - land.free * landScale - top;
  const size = Math.max(70, Math.min(width * 0.395, room * 0.455, 300));
  const y = top + room * 0.51;
  const radius = Math.max(height * 0.72, width * 0.9);
  const step = Math.min(1.1, Math.asin(Math.min(0.95, (width * 0.5 + size * 1.25) / radius)));
  const yearSize = Math.min(width * 0.225, room * 0.36, 230);
  return { width, height, view, x: width / 2, y, size, radius, step, yearY: top + room * 0.47, yearSize, ground, landScale, landBottom };
}

/** Move and turn the canvas so that (0, 0) is the middle of a picture at this angle on the wheel. */
export function placePicture(ctx: CanvasRenderingContext2D, layout: Layout, angle: number): void {
  ctx.translate(layout.x, layout.y + layout.radius);
  ctx.rotate(angle);
  ctx.translate(0, -layout.radius);
}

/** The same movement for a single point, in screen pixels. */
export function onScreen(layout: Layout, angle: number, x: number, y: number): Point {
  const down = y - layout.radius;
  const sin = Math.sin(angle);
  const cos = Math.cos(angle);
  return { x: layout.x + x * cos - down * sin, y: layout.y + layout.radius + x * sin + down * cos };
}
