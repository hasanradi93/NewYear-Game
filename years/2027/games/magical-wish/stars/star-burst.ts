import type { Particles } from '@shared/animations/particles';
import { sparkSprite } from '@shared/animations/sprites';
import { TAU } from '@shared/utilities/math';
import type { Point } from '../drawing/lines';
import { GOLD, WHITE } from './star-sprites';

/** Sparkles fly out of a star that was just reached. */
export function starBurst(sparkles: Particles, { x, y }: Point, count: number): void {
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * TAU;
    const speed = 40 + Math.random() * 150;
    sparkles.add({
      x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, drag: 3, gravity: 30, spin: 2,
      life: 0.5 + Math.random() * 0.7, size: 7 + Math.random() * 13, glow: true, sprite: sparkSprite(i % 3 ? GOLD : WHITE),
    });
  }
}
