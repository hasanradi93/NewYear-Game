import { flakeSprite } from '@shared/animations/sprites';
import type { Viewport } from '@shared/game-engine/viewport';
import { TAU } from '@shared/utilities/math';
import type { LookCamera } from '../player/camera';

interface Flake {
  x: number;
  y: number;
  /** 0 is far away, 1 is in front of our nose. */
  depth: number;
  phase: number;
}

export interface Weather {
  /** Snow begins softly when the game begins, because the ticket has its own. */
  begin(): void;
  update(dt: number, time: number, view: Viewport, camera: LookCamera): void;
  draw(ctx: CanvasRenderingContext2D, view: Viewport): void;
}

const wrap = (value: number, size: number): number => ((value % size) + size) % size;

/** Falling snow that moves with the view, so turning the head feels like standing in it. */
export function createWeather(calm: boolean, simple: boolean): Weather {
  const sprite = flakeSprite();
  const flakes: Flake[] = Array.from({ length: simple ? 26 : 64 }, () => ({ x: Math.random() * 2000, y: Math.random() * 1400, depth: Math.random() ** 2, phase: Math.random() * TAU }));
  let strength = 0;
  let begun = false;
  let lastX: number | null = null;

  return {
    begin() {
      begun = true;
    },
    update(dt, time, view, camera) {
      if (!begun) return;
      strength = Math.min(1, strength + dt * 0.5);
      const moved = lastX === null ? 0 : (camera.x - lastX) * camera.scale;
      lastX = camera.x;
      const slow = calm ? 0.35 : 1;
      for (const flake of flakes) {
        flake.y += (22 + flake.depth * 74) * dt * slow;
        flake.x += Math.sin(time * 0.7 + flake.phase) * (5 + flake.depth * 15) * dt * slow - moved * (0.7 + flake.depth * 0.9);
        flake.x = wrap(flake.x + 20, view.width + 40) - 20;
        flake.y = wrap(flake.y + 20, view.height + 40) - 20;
      }
    },
    draw(ctx, view) {
      if (strength === 0) return;
      ctx.setTransform(view.scale, 0, 0, view.scale, 0, 0);
      for (const flake of flakes) {
        const size = 3 + flake.depth * 13;
        ctx.globalAlpha = (0.8 - flake.depth * 0.42) * strength;
        ctx.drawImage(sprite, flake.x - size / 2, flake.y - size / 2, size, size);
      }
      ctx.globalAlpha = 1;
    },
  };
}
