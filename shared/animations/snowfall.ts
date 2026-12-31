import { createLoop } from '../game-engine/loop';
import { createCanvasStage } from '../game-engine/canvas-stage';
import type { QualityTier } from '../utilities/device';
import { TAU } from '../utilities/math';
import { flakeSprite } from './sprites';

interface Flake {
  x: number;
  y: number;
  depth: number;
  phase: number;
}

const COUNTS: Record<QualityTier, number> = { high: 110, medium: 70, low: 36 };

export interface Snowfall {
  /** Push the snow sideways for a moment, for example when the player drags. */
  gust(power: number): void;
  destroy(): void;
}

/** Falling snow above the scene, from tiny far flakes to large soft ones near the eye. */
export function createSnowfall(host: HTMLElement, quality: QualityTier, still = false): Snowfall {
  const stage = createCanvasStage(host, quality === 'high' ? 'medium' : 'low');
  stage.canvas.classList.add('stage--overlay');
  const sprite = flakeSprite();
  const flakes: Flake[] = Array.from({ length: COUNTS[quality] }, () => ({
    x: Math.random(),
    y: Math.random(),
    depth: Math.random() ** 2.2,
    phase: Math.random() * TAU,
  }));
  let wind = 0;

  const draw = (dt: number, time: number): void => {
    const { ctx, view } = stage;
    stage.begin();
    wind *= Math.exp(-1.4 * dt);
    for (const flake of flakes) {
      const size = 3 + flake.depth * 17;
      flake.y += ((26 + flake.depth * 78) * dt) / view.height;
      flake.x += ((Math.sin(time * 0.7 + flake.phase) * (6 + flake.depth * 16) + wind * (0.3 + flake.depth)) * dt) / view.width;
      if (flake.y > 1.05) {
        flake.y = -0.05;
        flake.x = Math.random();
      }
      flake.x = (((flake.x + 0.05) % 1.1) + 1.1) % 1.1 - 0.05;
      ctx.globalAlpha = 0.85 - flake.depth * 0.45;
      ctx.drawImage(sprite, flake.x * view.width - size / 2, flake.y * view.height - size / 2, size, size);
    }
  };

  const loop = createLoop(draw);
  if (still) stage.onResize(() => draw(0, 0));
  else loop.start();
  return {
    gust(power) {
      wind += power;
    },
    destroy() {
      loop.stop();
      stage.destroy();
    },
  };
}
