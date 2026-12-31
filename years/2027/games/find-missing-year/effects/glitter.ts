import { createParticles } from '@shared/animations/particles';
import { flakeSprite, glowSprite, sparkSprite } from '@shared/animations/sprites';
import { TAU } from '@shared/utilities/math';

const GOLD = '255, 206, 104';
const between = (low: number, high: number): number => low + Math.random() * (high - low);

/** Everything small that flies: gold dust, puffs of snow, hearts. Places and speeds are in village units. */
export interface Glitter {
  /** A round burst of golden stars. */
  burst(x: number, y: number, count: number, power?: number): void;
  /** One star that stays behind something that flies. */
  trail(x: number, y: number): void;
  /** Stars that hurry towards a place, to show the way. */
  stream(x: number, y: number, toX: number, toY: number): void;
  puff(x: number, y: number, size?: number, count?: number): void;
  heart(x: number, y: number, size?: number): void;
  update(dt: number): void;
  draw(ctx: CanvasRenderingContext2D): void;
  clear(): void;
}

function heartSprite(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  const light = ctx.createRadialGradient(26, 24, 2, 32, 32, 32);
  light.addColorStop(0, '#fff6ee');
  light.addColorStop(1, '#ff9fae');
  ctx.fillStyle = light;
  ctx.beginPath();
  ctx.moveTo(32, 56);
  ctx.bezierCurveTo(4, 36, 6, 10, 22, 10);
  ctx.bezierCurveTo(28, 10, 32, 15, 32, 19);
  ctx.bezierCurveTo(32, 15, 36, 10, 42, 10);
  ctx.bezierCurveTo(58, 10, 60, 36, 32, 56);
  ctx.fill();
  return canvas;
}

export function createGlitter(simple: boolean): Glitter {
  const cloud = createParticles(simple ? 60 : 130);
  const stars = createParticles(simple ? 80 : 190);
  const spark = sparkSprite(GOLD);
  const glow = glowSprite(GOLD);
  const flake = flakeSprite();
  const heart = heartSprite();
  const few = simple ? 0.5 : 1;

  return {
    burst(x, y, count, power = 150) {
      for (let i = 0; i < count * few; i += 1) {
        const a = Math.random() * TAU;
        const speed = power * between(0.25, 1);
        stars.add({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed - power * 0.25, life: between(0.6, 1.3), size: between(8, 22), shrink: 0.1, gravity: 130, drag: 1.8, spin: between(-3, 3), sprite: i % 4 ? spark : glow, glow: true });
      }
    },
    trail(x, y) {
      stars.add({ x: x + between(-9, 9), y: y + between(-9, 9), vx: between(-14, 14), vy: between(-6, 22), life: between(0.5, 1.1), size: between(7, 17), shrink: 0.1, gravity: 26, spin: between(-2, 2), sprite: Math.random() < 0.7 ? spark : glow, glow: true });
    },
    stream(x, y, toX, toY) {
      const far = Math.hypot(toX - x, toY - y) || 1;
      const reach = Math.min(far, 260);
      for (let i = 0; i < 18 * few; i += 1) {
        const speed = reach * between(0.7, 1.5);
        stars.add({ x: x + between(-14, 14), y: y + between(-14, 14), vx: ((toX - x) / far) * speed + between(-16, 16), vy: ((toY - y) / far) * speed + between(-30, 4), life: between(0.8, 1.7), size: between(8, 18), shrink: 0.2, drag: 0.55, spin: between(-2, 2), sprite: i % 3 ? spark : glow, glow: true, fadeIn: 0.05 });
      }
    },
    puff(x, y, size = 26, count = 7) {
      for (let i = 0; i < count * few; i += 1) {
        const a = -Math.PI * Math.random();
        const speed = size * between(0.8, 2.8);
        cloud.add({ x: x + between(-0.3, 0.3) * size, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, life: between(0.4, 0.9), size: size * between(0.35, 1), shrink: 0.5, gravity: size * 5, drag: 2.4, sprite: flake });
      }
    },
    heart(x, y, size = 26) {
      cloud.add({ x, y, vx: between(-5, 5), vy: -34, life: 2.6, size, shrink: 1.5, drag: 0.25, sprite: heart, fadeIn: 0.25 });
    },
    update(dt) {
      cloud.update(dt);
      stars.update(dt);
    },
    draw(ctx) {
      cloud.draw(ctx);
      stars.draw(ctx);
    },
    clear() {
      cloud.clear();
      stars.clear();
    },
  };
}
