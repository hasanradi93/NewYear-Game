import { glowSprite } from '@shared/animations/sprites';
import type { QualityTier } from '@shared/utilities/device';
import { clamp, TAU } from '@shared/utilities/math';
import type { RandomSource } from '@shared/utilities/random';
import { stamp } from '../stars/star-sprites';
import type { Layout } from '../story/layout';
import type { Mood } from '../story/mood';
import type { Sky } from './sky';
import { createStarfield, milkyWayRadius, STAR_NUMBERS } from './starfield';

const STARS: Record<QualityTier, number> = { high: 900, medium: 700, low: 450 };
const RAYS = 22;
const MIST = ['70, 96, 220', '150, 96, 214', '214, 130, 190'] as const;

/** One tall ray of northern light: green at its foot, then blue and violet, fading into the night. */
function paintRay(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  const up = ctx.createLinearGradient(0, 256, 0, 0);
  for (const [at, colour] of [[0, '40, 230, 170, 0'], [0.07, '60, 240, 180, 0.9'], [0.3, '40, 170, 220, 0.55'], [0.62, '120, 80, 235, 0.3'], [1, '190, 70, 200, 0']] as const) {
    up.addColorStop(at, `rgba(${colour})`);
  }
  ctx.fillStyle = up;
  ctx.fillRect(0, 0, 32, 256);
  ctx.globalCompositeOperation = 'destination-in';
  const across = ctx.createLinearGradient(0, 0, 32, 0);
  across.addColorStop(0, 'rgba(0, 0, 0, 0)');
  across.addColorStop(0.5, 'rgba(0, 0, 0, 1)');
  across.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = across;
  ctx.fillRect(0, 0, 32, 256);
  return canvas;
}

/** The same sky for browsers without WebGL, painted with soft pictures on an ordinary canvas. */
export function createPaintedSky(host: HTMLElement, quality: QualityTier, random: RandomSource, calm: boolean): Sky {
  const canvas = document.createElement('canvas');
  canvas.className = 'stage';
  const context = canvas.getContext('2d', { alpha: false });
  if (!context) throw new Error('Canvas is not available in this browser');
  const ctx = context;
  host.prepend(canvas);
  const ray = paintRay();
  const field = createStarfield(random, STARS[quality], 1.75);
  const warm = glowSprite('255, 226, 196');
  const cold = glowSprite('200, 220, 255');
  let layout: Layout | null = null;
  let night: CanvasGradient | string = '#0e1b4d';
  let scale = 1;
  let time = 40;

  const drawMilkyWay = ({ x, y, radius }: Layout, turn: number, light: number): void => {
    for (let i = 0; i < 54; i += 1) {
      const angle = (i / 54) * TAU;
      const away = (milkyWayRadius(angle) + 0.07 * Math.sin(i * 7.3)) * radius;
      const px = x + Math.sin(angle + turn) * away;
      const py = y + radius - Math.cos(angle + turn) * away;
      const size = radius * (0.36 + 0.14 * Math.sin(i * 3.1));
      if (py < layout!.ground + size && px > -size && px < layout!.width + size) stamp(ctx, glowSprite(MIST[i % 3]!), px, py, size, light * 0.2);
    }
  };

  const drawAurora = ({ width, ground }: Layout, power: number): void => {
    for (let layer = 0; layer < 3; layer += 1) {
      const strength = clamp(power * 1.5 - layer * 0.35);
      if (strength <= 0) continue;
      for (let i = 0; i < RAYS; i += 1) {
        const place = i / RAYS + 0.05 * Math.sin(time * 0.07 + i * 0.6 + layer * 2);
        const light = 0.5 + 0.5 * Math.sin(time * 0.24 + i * 1.7 + layer * 4.1);
        const wide = (width / RAYS) * (2.4 + light);
        const tall = ground * (0.34 + 0.32 * light + 0.12 * layer);
        const foot = ground * (0.99 - layer * 0.13) + ground * 0.05 * Math.sin(place * 7 + time * 0.11 + layer * 1.6);
        ctx.globalAlpha = strength * (0.14 + 0.42 * light);
        ctx.drawImage(ray, place * width - wide / 2, foot - tall, wide, tall);
      }
    }
  };

  const drawStars = ({ x, y, width, radius, ground }: Layout, turn: number): void => {
    const sin = Math.sin(turn);
    const cos = Math.cos(turn);
    for (let i = 0; i < field.length; i += STAR_NUMBERS) {
      const sx = field[i]! * radius;
      const sy = field[i + 1]! * radius;
      const px = x + sx * cos - sy * sin;
      const py = y + radius + sx * sin + sy * cos;
      if (px < 0 || px > width || py < 0 || py > ground) continue;
      const colour = field[i + 4]!;
      const twinkle = 0.74 + 0.26 * Math.sin(time * (0.7 + colour * 2.6) + field[i + 3]!);
      stamp(ctx, colour > 0.75 ? warm : cold, px, py, field[i + 2]! * 1.5, field[i + 5]! * twinkle * clamp((ground - py) / (ground * 0.2), 0.25));
    }
  };

  return {
    resize(view, next) {
      layout = next;
      scale = Math.min(view.scale, 1.5);
      canvas.width = Math.round(view.width * scale);
      canvas.height = Math.round(view.height * scale);
      night = ctx.createLinearGradient(0, 0, 0, next.ground);
      for (const [at, colour] of [[0, '#080d26'], [0.55, '#0e1b4d'], [0.86, '#25397f'], [1, '#4a4c9c']] as const) night.addColorStop(at, colour);
    },
    render(mood: Mood, dt: number) {
      if (!layout) return;
      time += dt * (calm ? 0.3 : 1);
      const turn = -mood.turn * layout.step - (calm ? 0 : time * 0.0022);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = night;
      ctx.fillRect(0, 0, layout.width, layout.height);
      ctx.globalCompositeOperation = 'lighter';
      drawMilkyWay(layout, turn, 1 - 0.4 * Math.min(1, mood.aurora));
      drawAurora(layout, mood.aurora * (1 + mood.pulse * 0.2));
      drawStars(layout, turn);
    },
    destroy() {
      canvas.width = 0;
      canvas.height = 0;
      canvas.remove();
    },
  };
}
