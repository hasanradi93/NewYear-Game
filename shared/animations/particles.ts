import { TAU } from '../utilities/math';

export interface ParticleOptions {
  x: number;
  y: number;
  vx?: number;
  vy?: number;
  /** Seconds. */
  life?: number;
  size?: number;
  /** Size at the end of life, relative to the start. */
  shrink?: number;
  gravity?: number;
  /** Air resistance per second. */
  drag?: number;
  spin?: number;
  sprite: CanvasImageSource & { width: number; height: number };
  /** Add light instead of covering, for sparks and glows. */
  glow?: boolean;
  fadeIn?: number;
}

interface Particle extends Required<ParticleOptions> {
  age: number;
  angle: number;
}

/** Small moving pictures: sparks, snow puffs, stars, confetti. */
export interface Particles {
  readonly count: number;
  add(options: ParticleOptions): void;
  update(dt: number): void;
  draw(ctx: CanvasRenderingContext2D): void;
  clear(): void;
}

export function createParticles(limit = 400): Particles {
  let items: Particle[] = [];

  return {
    get count() {
      return items.length;
    },
    add(options) {
      if (items.length >= limit) items.shift();
      items.push({
        vx: 0, vy: 0, life: 1, size: 16, shrink: 0.2, gravity: 0, drag: 0, spin: 0, glow: false, fadeIn: 0,
        ...options,
        age: 0,
        angle: Math.random() * TAU,
      });
    },
    update(dt) {
      for (const item of items) {
        const air = Math.exp(-item.drag * dt);
        item.vx *= air;
        item.vy = item.vy * air + item.gravity * dt;
        item.x += item.vx * dt;
        item.y += item.vy * dt;
        item.angle += item.spin * dt;
        item.age += dt;
      }
      items = items.filter((item) => item.age < item.life);
    },
    draw(ctx) {
      for (const item of items) {
        const t = item.age / item.life;
        const size = item.size * (1 + (item.shrink - 1) * t);
        const appear = item.fadeIn > 0 ? Math.min(1, item.age / item.fadeIn) : 1;
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, (1 - t) * 1.6)) * appear;
        if (item.glow) ctx.globalCompositeOperation = 'lighter';
        ctx.translate(item.x, item.y);
        ctx.rotate(item.angle);
        const ratio = item.sprite.height / item.sprite.width;
        ctx.drawImage(item.sprite, -size / 2, (-size * ratio) / 2, size, size * ratio);
        ctx.restore();
      }
    },
    clear() {
      items = [];
    },
  };
}
