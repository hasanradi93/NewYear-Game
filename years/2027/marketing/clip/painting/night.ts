import { TAU } from '@shared/utilities/math';
import { createRandom } from '@shared/utilities/random';
import type { Ctx } from './paint';
import { HEIGHT, WIDTH } from '../timeline';

const COLOURS = ['255, 190, 92', '255, 214, 140', '255, 128, 120', '150, 190, 255', '255, 170, 214', '140, 226, 190'] as const;

/** A deep winter night with lights out of focus: the calm background behind photos and cards. */
export function drawNight(ctx: Ctx, t: number): void {
  const air = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  air.addColorStop(0, '#0d1850');
  air.addColorStop(0.45, '#23348c');
  air.addColorStop(0.78, '#4b4aa4');
  air.addColorStop(1, '#6f5aa8');
  ctx.fillStyle = air;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  const random = createRandom(412);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 34; i += 1) {
    const size = random.range(26, 104);
    const x = random.range(-40, WIDTH + 40) + Math.sin(t * random.range(0.2, 0.5) + random.range(0, TAU)) * 46;
    const rise = random.range(0, HEIGHT) - t * random.range(26, 70);
    const y = ((rise % (HEIGHT + 240)) + HEIGHT + 240) % (HEIGHT + 240) - 120;
    const colour = random.pick(COLOURS);
    const breath = 0.6 + 0.4 * Math.sin(t * random.range(0.8, 2) + random.range(0, TAU));
    const alpha = random.range(0.1, 0.24) * breath;
    // The rim of a light out of focus is a little brighter than its middle.
    const disc = ctx.createRadialGradient(x, y, 0, x, y, size);
    disc.addColorStop(0, `rgba(${colour}, ${alpha * 0.72})`);
    disc.addColorStop(0.84, `rgba(${colour}, ${alpha})`);
    disc.addColorStop(1, `rgba(${colour}, 0)`);
    ctx.fillStyle = disc;
    ctx.fillRect(x - size, y - size, size * 2, size * 2);
  }
  ctx.restore();
}
