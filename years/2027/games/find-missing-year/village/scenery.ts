import type { Viewport } from '@shared/game-engine/viewport';
import { TAU } from '@shared/utilities/math';
import type { LookCamera } from '../player/camera';
import type { LayerName, Pictures } from './pictures';
import { VILLAGE } from './places';

interface Layer {
  /** 1 moves with the village, less is farther away. */
  depth: number;
  left: number;
  width: number;
  /** Upper and lower edge as parts of the village height, as cut in assets/layers.recipe.json. */
  top: number;
  bottom: number;
}

const LAYERS: Record<LayerName, Layer> = {
  far: { depth: 0.4, left: 0, width: 1800, top: 0.26, bottom: 0.74 },
  hill: { depth: 0.7, left: 0, width: 1800, top: 0.4, bottom: 0.8 },
  left: { depth: 1, left: 0, width: 900, top: 0.17, bottom: 1 },
  right: { depth: 1, left: 900, width: 900, top: 0.17, bottom: 1 },
  near: { depth: 1.28, left: -360, width: 2520, top: 0.42, bottom: 1 },
};

const SKY: readonly [number, string][] = [[0, '#101f5e'], [0.24, '#1c3180'], [0.4, '#33479f'], [0.52, '#5a58a8'], [0.62, '#a06f9f'], [0.7, '#e0918b'], [1, '#e8a184']];
const STAR_DEPTH = 0.16;

export interface Scenery {
  resize(view: Viewport, camera: LookCamera): void;
  /** Sky and stars, in CSS pixels. */
  drawSky(ctx: CanvasRenderingContext2D, camera: LookCamera, time: number): void;
  drawMountains(ctx: CanvasRenderingContext2D, camera: LookCamera): void;
  drawHill(ctx: CanvasRenderingContext2D, camera: LookCamera): void;
  drawVillage(ctx: CanvasRenderingContext2D, camera: LookCamera): void;
  drawNear(ctx: CanvasRenderingContext2D, camera: LookCamera): void;
  /** Is there a house, a tree or snow at this place, or only sky? */
  solid(x: number, y: number): boolean;
}

/** A very small copy of the village picture that remembers where it is not empty. */
function traceOutline(pictures: Pictures): (x: number, y: number) => boolean {
  const step = 12;
  const canvas = document.createElement('canvas');
  canvas.width = VILLAGE.width / step;
  canvas.height = Math.ceil(VILLAGE.height / step);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return (_x, y) => y > VILLAGE.height * 0.55;
  for (const name of ['left', 'right'] as const) {
    const { left, width, top, bottom } = LAYERS[name];
    ctx.drawImage(pictures.layers[name], left / step, (top * VILLAGE.height) / step, width / step, ((bottom - top) * VILLAGE.height) / step);
  }
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  return (x, y) => {
    const column = Math.min(canvas.width - 1, Math.max(0, Math.floor(x / step)));
    const row = Math.min(canvas.height - 1, Math.max(0, Math.floor(y / step)));
    return (data[(row * canvas.width + column) * 4 + 3] ?? 0) > 120;
  };
}

/** The painted layers of the village and the living sky behind them. */
export function createScenery(pictures: Pictures, calm: boolean, simple: boolean): Scenery {
  const stars = Array.from({ length: simple ? 95 : 205 }, () => {
    const y = Math.random() ** 1.35 * 0.5;
    return { x: 150 + Math.random() * 1500, y: y * VILLAGE.height, size: 0.7 + Math.random() ** 3 * 1.9, phase: Math.random() * TAU, pace: 0.6 + Math.random() * 2.2 };
  });
  let sky: CanvasGradient | string = '#1c3180';
  let width = 1;
  let height = 1;

  const lay = (ctx: CanvasRenderingContext2D, camera: LookCamera, name: LayerName): void => {
    const { depth, left, width: wide, top, bottom } = LAYERS[name];
    if (!camera.sees(VILLAGE.width / 2 + (left + wide / 2 - VILLAGE.width / 2) / depth, wide / 2 / depth + 8)) return;
    camera.enter(ctx, depth);
    ctx.drawImage(pictures.layers[name], left, top * VILLAGE.height, wide, (bottom - top) * VILLAGE.height);
  };

  return {
    resize(view, camera) {
      width = view.width;
      height = view.height;
      const ctx = document.createElement('canvas').getContext('2d');
      if (!ctx) return;
      const start = camera.screenY(0, STAR_DEPTH);
      const light = ctx.createLinearGradient(0, start, 0, start + VILLAGE.height * camera.scale);
      for (const [stop, colour] of SKY) light.addColorStop(stop, colour);
      sky = light;
    },
    drawSky(ctx, camera, time) {
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = '#fff4dc';
      for (const star of stars) {
        const x = camera.screenX(star.x, STAR_DEPTH);
        const y = camera.screenY(star.y, STAR_DEPTH);
        if (x < -4 || x > width + 4 || y < -4 || y > height) continue;
        const twinkle = calm ? 0.75 : 0.55 + 0.45 * Math.sin(time * star.pace + star.phase);
        ctx.globalAlpha = twinkle * (1 - star.y / (VILLAGE.height * 0.56));
        ctx.beginPath();
        ctx.arc(x, y, star.size, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    },
    drawMountains: (ctx, camera) => lay(ctx, camera, 'far'),
    drawHill: (ctx, camera) => lay(ctx, camera, 'hill'),
    drawVillage(ctx, camera) {
      lay(ctx, camera, 'left');
      lay(ctx, camera, 'right');
    },
    drawNear: (ctx, camera) => lay(ctx, camera, 'near'),
    solid: traceOutline(pictures),
  };
}
