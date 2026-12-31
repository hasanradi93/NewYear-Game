import { damp } from '@shared/utilities/math';
import type { Point } from '../drawing/lines';
import { GOLD, haloSprite, PEARL, stamp, starSprite } from './star-sprites';

/** `asleep` waits for its turn, `next` calls the player, `found` belongs to the drawing. */
export type StarState = 'asleep' | 'next' | 'found';

/** One star of a picture. It jumps and shines when it is touched. */
export class SkyStar implements Point {
  /** Light of the last note, fades by itself. */
  glow = 0;
  private size = 1;
  private speed = 0;
  private clock = 0;

  constructor(readonly x: number, readonly y: number, private readonly phase: number) {}

  pulse(power: number): void {
    this.glow = Math.max(this.glow, power);
    this.speed += 7 * power;
  }

  update(dt: number): void {
    this.clock += dt;
    this.glow = damp(this.glow, 0, 2.6, dt);
    this.speed += (-(this.size - 1) * 190 - this.speed * 13) * dt;
    this.size += this.speed * dt;
  }

  /** Draw at (x, y). `grow` fits the stars to the screen, `near` is how close the finger is. */
  draw(ctx: CanvasRenderingContext2D, x: number, y: number, state: StarState, colour: string, grow: number, alpha: number, near = 0): void {
    if (alpha <= 0) return;
    const { clock, glow } = this;
    const size = grow * this.size * (0.4 + 0.6 * alpha);
    if (state === 'next') {
      const wave = (clock * 0.55) % 1;
      stamp(ctx, haloSprite(GOLD), x, y, (46 + 84 * wave) * grow, alpha * (1 - wave) * Math.min(1, wave * 4) * 0.75);
      const beat = 0.5 + 0.5 * Math.sin(clock * 3.6);
      stamp(ctx, starSprite(GOLD), x, y, (82 + 12 * beat + near * 26) * size, alpha);
      return;
    }
    const twinkle = Math.sin(clock * 2.2 + this.phase) * 0.5 + 0.5;
    const found = state === 'found';
    const base = found ? 46 + 3 * twinkle : 31 + 7 * twinkle;
    stamp(ctx, starSprite(found ? colour : PEARL), x, y, base * size * (1 + glow * 0.9), alpha * (found ? 0.8 : 0.72 + 0.2 * twinkle) + glow * 0.2);
    if (glow > 0.02) stamp(ctx, haloSprite(GOLD), x, y, (44 + (1 - glow) * 110) * grow, alpha * glow * 0.6);
  }
}
