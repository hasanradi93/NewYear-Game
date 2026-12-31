import { glowSprite } from '@shared/animations/sprites';
import { TAU } from '@shared/utilities/math';

export const GOLD = '255, 206, 122';
export const PEARL = '168, 200, 255';
export const WHITE = '255, 252, 242';

const SIZE = 192;
const cache = new Map<string, HTMLCanvasElement>();

function sprite(key: string, draw: (ctx: CanvasRenderingContext2D, middle: number) => void): HTMLCanvasElement {
  const known = cache.get(key);
  if (known) return known;
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  if (ctx) draw(ctx, SIZE / 2);
  cache.set(key, canvas);
  return canvas;
}

/** A round soft light stretched into a long thin ray. */
function ray(ctx: CanvasRenderingContext2D, colour: string, length: number, width: number, turn: number, alpha: number): void {
  ctx.save();
  ctx.translate(SIZE / 2, SIZE / 2);
  ctx.rotate(turn);
  ctx.globalAlpha = alpha;
  ctx.drawImage(glowSprite(colour), -length / 2, -width / 2, length, width);
  ctx.restore();
}

/** A big friendly star: warm glow, four long soft rays, four short ones and a bright round heart. */
export const starSprite = (colour: string): HTMLCanvasElement =>
  sprite(`star ${colour}`, (ctx, middle) => {
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.5;
    ctx.drawImage(glowSprite(colour), middle * 0.2, middle * 0.2, middle * 1.6, middle * 1.6);
    for (let i = 0; i < 4; i += 1) {
      const long = i % 2 === 0;
      ray(ctx, colour, SIZE * (long ? 0.98 : 0.5), SIZE * (long ? 0.07 : 0.08), (i / 8) * TAU, 0.9);
      ray(ctx, WHITE, SIZE * (long ? 0.7 : 0.34), SIZE * 0.04, (i / 8) * TAU, 0.9);
    }
    ctx.globalAlpha = 1;
    for (const size of [0.44, 0.3, 0.2]) {
      ctx.drawImage(glowSprite(size === 0.44 ? colour : WHITE), middle * (1 - size), middle * (1 - size), middle * 2 * size, middle * 2 * size);
    }
  });

/** A wide soft wave of light that spreads from a star, without a hard edge. */
export const haloSprite = (colour: string): HTMLCanvasElement =>
  sprite(`halo ${colour}`, (ctx, middle) => {
    const light = ctx.createRadialGradient(middle, middle, middle * 0.2, middle, middle, middle);
    light.addColorStop(0, `rgba(${colour}, 0)`);
    light.addColorStop(0.45, `rgba(${colour}, 0.16)`);
    light.addColorStop(0.72, `rgba(${colour}, 0.5)`);
    light.addColorStop(0.84, `rgba(${colour}, 0.24)`);
    light.addColorStop(1, `rgba(${colour}, 0)`);
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, SIZE, SIZE);
  });

/** A faint puff, for smoke and mist. */
export const puffSprite = (colour: string): HTMLCanvasElement =>
  sprite(`puff ${colour}`, (ctx) => {
    ctx.globalAlpha = 0.3;
    ctx.drawImage(glowSprite(colour), 0, 0, SIZE, SIZE);
  });

/** A tiny shining heart. */
export const heartSprite = (colour: string): HTMLCanvasElement =>
  sprite(`heart ${colour}`, (ctx, middle) => {
    ctx.globalAlpha = 0.5;
    ctx.drawImage(glowSprite(colour), 0, 0, SIZE, SIZE);
    ctx.globalAlpha = 1;
    ctx.translate(middle, middle * 1.42);
    ctx.scale(middle * 0.62, middle * 0.62);
    ctx.fillStyle = `rgb(${colour})`;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-1.5, -0.95, -0.72, -1.72, 0, -1.02);
    ctx.bezierCurveTo(0.72, -1.72, 1.5, -0.95, 0, 0);
    ctx.fill();
  });

/** Draw a square sprite with its middle on (x, y). */
export function stamp(ctx: CanvasRenderingContext2D, image: HTMLCanvasElement, x: number, y: number, size: number, alpha: number): void {
  if (alpha <= 0.004 || size <= 0) return;
  ctx.globalAlpha = Math.min(1, alpha);
  ctx.drawImage(image, x - size / 2, y - size / 2, size, size);
}
