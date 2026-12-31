import { HEIGHT, WIDTH } from '../timeline';
import type { Ctx } from './paint';

/** Widest blur on the screen, and the blur inside the small copy, both in points. */
const WIDE = 15;
const FINE = 2.5;

const small = document.createElement('canvas').getContext('2d')!;

/**
 * Takes everything that is painted so far out of focus, like a camera that looks at something nearer. `soft` goes from 0 to 1.
 * A small copy is blurred and drawn large again, because blurring the large picture would take seconds.
 */
export function drawOutOfFocus(ctx: Ctx, soft: number): void {
  if (soft <= 0.01) return;
  const shrink = Math.max(1, (soft * WIDE) / FINE);
  const [w, h] = [Math.round(WIDTH / shrink), Math.round(HEIGHT / shrink)];
  small.canvas.width = w;
  small.canvas.height = h;
  small.imageSmoothingQuality = 'high';
  small.filter = `blur(${(soft * WIDE) / shrink}px)`;
  small.drawImage(ctx.canvas, 0, 0, w, h);
  // The picture also comes a little closer, so that its faded borders stay outside.
  const zoom = 1 + soft * 0.07;
  ctx.save();
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(small.canvas, (WIDTH * (1 - zoom)) / 2, (HEIGHT * (1 - zoom)) / 2, WIDTH * zoom, HEIGHT * zoom);
  ctx.restore();
}
