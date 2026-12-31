import { easeOutBack } from '@shared/animations/easing';
import { glowSprite } from '@shared/animations/sprites';
import type { Viewport } from '@shared/game-engine/viewport';
import { arrival, digitSprite, swing, type Hooks } from './hooks';
import { PIXELS_PER_METRE, type Sprites } from '../village/pictures';

/** The sprite of the sign is this many metres wide, and its slots sit at these places. */
const WIDE = 2.72;
const SLOTS = [-0.93, -0.31, 0.31, 0.93];

/** The sign of the clock tower in small. It always hangs at the top, so everybody knows what is missing. */
export interface LittleSign {
  /** Let it down on its ropes. */
  show(): void;
  hide(): void;
  resize(view: Viewport): void;
  /** Does a finger touch the sign? In CSS pixels. */
  touches(x: number, y: number): boolean;
  bump(): void;
  update(dt: number): void;
  draw(ctx: CanvasRenderingContext2D, view: Viewport): void;
}

export function createLittleSign(sprites: Sprites, hooks: Hooks): LittleSign {
  const at = { x: 0, y: 0, metre: 50 };
  let lowered = 0;
  let goal = 0;
  let sway = 99;

  return {
    show() {
      goal = 1;
    },
    hide() {
      goal = 0;
    },
    resize({ width, height, safeTop }) {
      const short = height < 480;
      const wide = short ? 124 : Math.min(230, Math.max(148, width * 0.3));
      at.metre = wide / WIDE;
      // Short screens keep the sky free: the sign hangs in the corner below the help button.
      at.x = short ? 24 + wide / 2 : width / 2;
      at.y = (short ? 66 : 70) + safeTop + at.metre * 0.52;
    },
    touches: (x, y) => goal === 1 && Math.abs(x - at.x) < at.metre * 1.4 && Math.abs(y - at.y) < at.metre * 0.5,
    bump() {
      sway = 0;
      for (const hook of hooks.all) hook.age = Math.max(0, hook.age > 1 ? 0 : hook.age);
    },
    update(dt) {
      sway += dt;
      lowered += Math.sign(goal - lowered) * Math.min(Math.abs(goal - lowered), dt * 1.7);
    },
    draw(ctx, view) {
      if (lowered <= 0) return;
      const { metre } = at;
      const drop = (1 - (goal ? easeOutBack(lowered) : lowered ** 3)) * -(at.y + metre);
      const turn = sway > 4 ? 0 : Math.sin(sway * 7) * Math.exp(-sway * 1.6) * 0.05;
      ctx.setTransform(view.scale, 0, 0, view.scale, 0, 0);
      ctx.save();
      ctx.translate(at.x, at.y + drop - metre * 1.4);
      ctx.rotate(turn);
      ctx.translate(0, metre * 1.4);
      sprites.draw(ctx, 'sign', 0, 0, { scale: metre / PIXELS_PER_METRE });
      hooks.all.forEach((hook, index) => {
        if (!hook.filled) return;
        const x = SLOTS[index]! * metre;
        const flash = Math.exp(-hook.age * 2.2);
        if (flash > 0.02) {
          const wide = metre * 2.2;
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = flash;
          ctx.drawImage(glowSprite('255, 206, 104'), x - wide / 2, -wide / 2, wide, wide);
          ctx.globalCompositeOperation = 'source-over';
          ctx.globalAlpha = 1;
        }
        const half = metre * 0.36;
        const lean = swing(hook);
        sprites.draw(ctx, digitSprite(hook.digit), x - Math.sin(lean) * half, -half + Math.cos(lean) * half, { scale: (metre * 0.74 * arrival(hook)) / PIXELS_PER_METRE, turn: lean });
      });
      ctx.restore();
    },
  };
}
