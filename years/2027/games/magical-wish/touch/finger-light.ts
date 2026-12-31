import type { Particles } from '@shared/animations/particles';
import { glowSprite, sparkSprite } from '@shared/animations/sprites';
import { damp, lerp } from '@shared/utilities/math';
import type { Point } from '../drawing/lines';
import { GOLD, stamp, WHITE } from '../stars/star-sprites';

const TAIL = 26;
/** From a wide faint glow to a thin bright heart: width, brightness, colour. */
const STROKES = [[17, 0.07, GOLD], [9, 0.14, GOLD], [4.6, 0.5, GOLD], [1.9, 0.95, WHITE]] as const;

export interface FingerLight {
  /** `anchor` is the last star that was reached, the line of light starts there. */
  update(dt: number, finger: { x: number; y: number; pressed: boolean }, anchor: Point | null): void;
  draw(ctx: CanvasRenderingContext2D): void;
}

/** The magic under the finger: a soft tail of light, falling sparkles, and an elastic line back to the last star. */
export function createFingerLight(sparkles: Particles): FingerLight {
  const tail = Array.from({ length: TAIL }, () => ({ x: 0, y: 0, light: 0 }));
  let head = 0;
  let clock = 0;
  let glow = 0;
  let hold = 0;
  let dust = 0;
  let start: Point | null = null;
  const end = { x: 0, y: 0 };
  const bend = { x: 0, y: 0, vx: 0, vy: 0 };

  const bowX = (t: number): number => (1 - t) ** 2 * (start?.x ?? 0) + 2 * (1 - t) * t * bend.x + t * t * end.x;
  const bowY = (t: number): number => (1 - t) ** 2 * (start?.y ?? 0) + 2 * (1 - t) * t * bend.y + t * t * end.y;

  /** The middle of the line follows late, like a loose string. */
  const swing = (dt: number, from: Point): void => {
    const middleX = (from.x + end.x) / 2;
    const middleY = (from.y + end.y) / 2 + Math.hypot(end.x - from.x, end.y - from.y) * 0.08;
    bend.vx += ((middleX - bend.x) * 260 - bend.vx * 15) * dt;
    bend.vy += ((middleY - bend.y) * 260 - bend.vy * 15) * dt;
    bend.x += bend.vx * dt;
    bend.y += bend.vy * dt;
  };

  const drawLine = (ctx: CanvasRenderingContext2D): void => {
    if (!start || hold < 0.02) return;
    ctx.lineCap = 'round';
    for (const [width, alpha, colour] of STROKES) {
      ctx.globalAlpha = alpha * Math.min(1, hold * 1.4);
      ctx.strokeStyle = `rgb(${colour})`;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      ctx.quadraticCurveTo(bend.x, bend.y, end.x, end.y);
      ctx.stroke();
    }
    for (let i = 0; i < 3; i += 1) {
      const t = (clock * 1.1 + i / 3) % 1;
      stamp(ctx, glowSprite(WHITE), bowX(t), bowY(t), 15, hold * Math.sin(t * Math.PI) * 0.8);
    }
  };

  return {
    update(dt, finger, anchor) {
      clock += dt;
      glow = damp(glow, finger.pressed ? 1 : 0, finger.pressed ? 18 : 7, dt);
      hold = damp(hold, finger.pressed && anchor ? 1 : 0, finger.pressed ? 16 : 11, dt);
      if (anchor && anchor !== start) {
        if (!start || hold < 0.1) Object.assign(bend, { x: anchor.x, y: anchor.y, vx: 0, vy: 0 });
        start = anchor;
      }
      if (start) {
        end.x = lerp(start.x, finger.x, hold);
        end.y = lerp(start.y, finger.y, hold);
        swing(Math.min(dt, 0.025), start);
      }
      for (const spot of tail) spot.light = Math.max(0, spot.light - dt * 3.2);
      if (!finger.pressed) return;
      const last = tail[head]!;
      const moved = Math.hypot(finger.x - last.x, finger.y - last.y);
      if (last.light === 0 || moved > 5) {
        head = (head + 1) % TAIL;
        Object.assign(tail[head]!, { x: finger.x, y: finger.y, light: 1 });
      }
      dust += dt * (14 + Math.min(60, moved * 4));
      for (; dust >= 1; dust -= 1) {
        sparkles.add({
          x: finger.x + (Math.random() - 0.5) * 16, y: finger.y + (Math.random() - 0.5) * 16,
          vx: (Math.random() - 0.5) * 46, vy: (Math.random() - 0.5) * 46 + 8, gravity: 34, drag: 1.4,
          life: 0.5 + Math.random() * 0.8, size: 5 + Math.random() * 11, spin: 1.5, glow: true, sprite: sparkSprite(Math.random() < 0.6 ? GOLD : WHITE),
        });
      }
    },
    draw(ctx) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const spot of tail) stamp(ctx, glowSprite(GOLD), spot.x, spot.y, 10 + 24 * spot.light, spot.light * 0.3);
      drawLine(ctx);
      if (glow > 0.02) {
        const { x, y } = tail[head]!;
        stamp(ctx, glowSprite(GOLD), x, y, 92, glow * 0.4);
        stamp(ctx, glowSprite(WHITE), x, y, 34, glow * 0.85);
      }
      ctx.restore();
    },
  };
}
