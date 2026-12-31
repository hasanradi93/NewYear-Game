import { createRandom } from '@shared/utilities/random';
import type { Ctx } from './paint';
import { HEIGHT, WIDTH } from '../timeline';

interface Layer {
  count: number;
  size: [number, number];
  speed: number;
  sway: number;
  alpha: number;
}

/** Far away, in the middle, and right in front of the camera. */
const LAYERS: Layer[] = [
  { count: 210, size: [3, 6], speed: 95, sway: 16, alpha: 0.75 },
  { count: 70, size: [8, 14], speed: 175, sway: 34, alpha: 0.8 },
  { count: 13, size: [34, 70], speed: 330, sway: 70, alpha: 0.2 },
];

const flake = (() => {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const soft = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  soft.addColorStop(0, 'rgba(255, 255, 255, 1)');
  soft.addColorStop(0.45, 'rgba(255, 255, 255, 0.85)');
  soft.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = soft;
  ctx.fillRect(0, 0, 64, 64);
  return canvas;
})();

/** The same moment always looks the same, so the clip can be drawn frame by frame. */
export function drawSnow(ctx: Ctx, t: number, strength = 1): void {
  LAYERS.forEach((layer, index) => {
    const random = createRandom(100 + index);
    ctx.globalAlpha = layer.alpha * strength;
    for (let i = 0; i < layer.count; i += 1) {
      const size = random.range(layer.size[0], layer.size[1]);
      const x = random.range(-40, WIDTH + 40) + Math.sin(t * random.range(0.5, 1.2) + random.range(0, 6)) * layer.sway;
      const fall = random.range(0, HEIGHT + 160) + t * layer.speed * random.range(0.75, 1.25);
      ctx.drawImage(flake, x - size / 2, (fall % (HEIGHT + 160)) - 80, size, size);
    }
  });
  ctx.globalAlpha = 1;
}
