import { TAU } from '@shared/utilities/math';
import type { World } from '../village/world';

interface Print {
  x: number;
  y: number;
  turn: number;
  /** Seconds until it appears. */
  delay: number;
}

const STAYS = 5.5;

/** Drawn larger than real mice would leave them, so that nobody on a phone misses them. */
const SIZE = 1.9;

/** Footprints in the snow that end in an arrow. They show the way to a number outside the picture. */
export interface Trail {
  point(towards: number): void;
  clear(): void;
  update(dt: number): void;
  draw(ctx: CanvasRenderingContext2D): void;
}

export function createTrail(world: World): Trail {
  let prints: Print[] = [];
  let age = 99;

  return {
    point(towards) {
      const { camera, sounds } = world;
      const way = towards > camera.x ? 1 : -1;
      const y = Math.min(668, camera.y + camera.height / 2 - 125);
      const start = camera.x - way * camera.width * 0.12;
      const gap = 30;
      const steps = Math.min(8, Math.floor((camera.width * 0.44) / gap));
      prints = [];
      for (let i = 0; i < steps; i += 1) prints.push({ x: start + way * i * gap, y: y + (i % 2 ? 12 : -12), turn: way > 0 ? 0 : Math.PI, delay: i * 0.1 });
      const tip = start + way * (steps + 0.4) * gap;
      const late = steps * 0.1;
      for (const [back, side] of [[0, 0], [0.95, -0.85], [0.95, 0.85], [1.9, -1.7], [1.9, 1.7]] as const) {
        prints.push({ x: tip - way * back * gap, y: y + side * gap, turn: Math.atan2(-side, way * 1.2), delay: late + back * 0.1 });
      }
      for (let i = 0; i < steps; i += 2) sounds.play('tap', start + way * i * gap, { delay: i * 0.1, volume: 0.16, pitch: 1.7 });
      age = 0;
    },
    clear() {
      prints = [];
    },
    update(dt) {
      age += dt;
      if (age > STAYS) prints = [];
    },
    draw(ctx) {
      if (prints.length === 0) return;
      const fade = Math.min(1, (STAYS - age) * 1.4);
      for (const print of prints) {
        const here = Math.min(1, (age - print.delay) * 6);
        if (here <= 0) continue;
        ctx.save();
        ctx.translate(print.x, print.y);
        ctx.scale(SIZE, SIZE * 0.72);
        ctx.rotate(print.turn);
        ctx.globalAlpha = fade * here;
        for (const [colour, shift] of [['#ffe9ae', 1.6], ['#22306c', 0]] as const) {
          ctx.fillStyle = colour;
          ctx.beginPath();
          ctx.ellipse(-1, shift, 4.6, 4, 0, 0, TAU);
          for (const [tx, ty] of [[4.6, -4.2], [6.8, 0], [4.6, 4.2]] as const) {
            ctx.moveTo(tx + 1.8, ty + shift);
            ctx.arc(tx, ty + shift, 1.8, 0, TAU);
          }
          ctx.fill();
        }
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    },
  };
}
