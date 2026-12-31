import { easeInOut } from '@shared/animations/easing';
import type { Particles } from '@shared/animations/particles';
import { glowSprite, sparkSprite } from '@shared/animations/sprites';
import type { Point } from '../drawing/lines';
import { GOLD, PEARL, stamp, WHITE } from '../stars/star-sprites';
import type { Layout } from '../story/layout';

interface Meteor {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
}

export interface Wanderers {
  /** A shooting star, now. */
  shoot(layout: Layout): void;
  /** The little comet flies along `way` from 0 to 1 and shows where to go. */
  guide(way: (t: number) => Point | null): void;
  /** `often` is the usual time between two shooting stars in seconds, 0 for none. */
  update(dt: number, layout: Layout, often: number): void;
  draw(ctx: CanvasRenderingContext2D): void;
  readonly guiding: boolean;
}

const GUIDE_TIME = 1.5;

/** Shooting stars, and the friendly comet that helps when nothing happens for a while. */
export function createWanderers(sparkles: Particles): Wanderers {
  let meteors: Meteor[] = [];
  let way: ((t: number) => Point | null) | null = null;
  let flight = 0;
  let next = 3.5;
  let head: Point | null = null;

  const shoot = ({ width, height, ground }: Layout): void => {
    const side = Math.random() < 0.5 ? -1 : 1;
    const speed = Math.max(width, height) * (0.75 + Math.random() * 0.35);
    const slope = 0.32 + Math.random() * 0.3;
    meteors.push({
      x: width * (0.5 - side * (0.1 + Math.random() * 0.5)), y: ground * (0.06 + Math.random() * 0.3),
      vx: side * speed * Math.cos(slope), vy: speed * Math.sin(slope), age: 0, life: 0.75 + Math.random() * 0.4,
    });
  };

  return {
    shoot,
    get guiding() {
      return way !== null;
    },
    guide(path) {
      way = path;
      flight = 0;
    },
    update(dt, layout, often) {
      next -= dt;
      if (often > 0 && next <= 0) {
        shoot(layout);
        next = often * (0.6 + Math.random() * 0.8);
      }
      for (const meteor of meteors) {
        meteor.age += dt;
        meteor.x += meteor.vx * dt;
        meteor.y += meteor.vy * dt;
      }
      if (meteors.some((meteor) => meteor.age >= meteor.life)) meteors = meteors.filter((meteor) => meteor.age < meteor.life);
      head = null;
      if (!way) return;
      flight += dt / GUIDE_TIME;
      head = flight < 1 ? way(easeInOut(flight)) : null;
      if (!head) {
        way = null;
        return;
      }
      sparkles.add({ ...head, vx: (Math.random() - 0.5) * 30, vy: (Math.random() - 0.5) * 30, life: 0.7, size: 6 + Math.random() * 9, glow: true, sprite: sparkSprite(GOLD) });
    },
    draw(ctx) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const { x, y, vx, vy, age, life } of meteors) {
        const light = Math.sin((age / life) * Math.PI);
        const length = Math.hypot(vx, vy) * 0.2 * light;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(Math.atan2(vy, vx));
        ctx.globalAlpha = light * 0.9;
        ctx.drawImage(glowSprite(PEARL), 32, 0, 32, 64, 0, -4, 8, 8);
        ctx.drawImage(glowSprite(PEARL), 0, 0, 32, 64, -length, -1.7, length, 3.4);
        ctx.drawImage(glowSprite(WHITE), 0, 0, 32, 64, -length * 0.4, -2.6, length * 0.4, 5.2);
        ctx.restore();
      }
      if (head) {
        stamp(ctx, glowSprite(GOLD), head.x, head.y, 74, 0.6);
        stamp(ctx, glowSprite(WHITE), head.x, head.y, 26, 1);
      }
      ctx.restore();
    },
  };
}
