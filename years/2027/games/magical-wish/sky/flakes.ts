import { flakeSprite } from '@shared/animations/sprites';
import { TAU } from '@shared/utilities/math';
import type { Layout } from '../story/layout';

export interface Flakes {
  /** `amount` is 0 for a clear sky and 1 for the full snowfall. */
  update(dt: number, amount: number): void;
  draw(ctx: CanvasRenderingContext2D, layout: Layout): void;
}

/** Slow soft snow for the ending. It begins with single flakes. */
export function createFlakes(count: number): Flakes {
  const sprite = flakeSprite();
  const flakes = Array.from({ length: count }, (_, index) => ({ x: Math.random(), y: Math.random(), depth: Math.random() ** 2, phase: Math.random() * TAU, light: 0, turn: index / count }));
  let clock = 0;
  return {
    update(dt, amount) {
      if (amount <= 0) return;
      clock += dt;
      for (const flake of flakes) {
        flake.y += dt * (0.035 + flake.depth * 0.075);
        if (flake.y > 1.04) Object.assign(flake, { y: -0.04, x: Math.random() });
        if (flake.turn < amount) flake.light = Math.min(1, flake.light + dt * 0.8);
      }
    },
    draw(ctx, { width, height }) {
      ctx.save();
      for (const { x, y, depth, phase, light } of flakes) {
        if (light <= 0) continue;
        const size = 4 + depth * 12;
        ctx.globalAlpha = light * (0.8 - depth * 0.35);
        ctx.drawImage(sprite, x * width + Math.sin(clock * 0.8 + phase) * (8 + depth * 18) - size / 2, y * height - size / 2, size, size);
      }
      ctx.restore();
    },
  };
}
