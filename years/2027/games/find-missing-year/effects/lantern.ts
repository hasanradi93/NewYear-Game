import { glowSprite } from '@shared/animations/sprites';

const WARM = '255, 190, 104';

/** Warm light around a street lamp. */
export function drawLantern(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, strength = 1): void {
  if (strength <= 0) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const [wide, light] of [[size * 3.4, 0.34], [size * 1.1, 0.6]] as const) {
    ctx.globalAlpha = light * Math.min(1, strength);
    ctx.drawImage(glowSprite(WARM), x - wide / 2, y - wide / 2, wide, wide);
  }
  ctx.restore();
}
