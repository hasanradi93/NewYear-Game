import { HEIGHT, WIDTH } from '../timeline';
import { glow, part, type Ctx } from './paint';

/** Warm light that joins two scenes. `since` is the time since the cut between them, in seconds. A small `strength` is for quick cuts. */
export function drawFlash(ctx: Ctx, since: number, strength = 1): void {
  const flash = since < 0 ? part(since, -0.14, 0) : 1 - part(since, 0, 0.4);
  if (flash <= 0 || flash > 1) return;
  ctx.fillStyle = `rgba(255, 240, 206, ${flash ** 4 * strength})`;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  glow(ctx, WIDTH / 2, 820, 500 + 1300 * flash, '255, 206, 110', flash * strength);
}
