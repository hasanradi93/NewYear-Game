import { clamp } from '@shared/utilities/math';

export type Ctx = CanvasRenderingContext2D;

export const COLOUR = { paper: '#fff8ea', ink: '#1d2440', berry: '#c8283f', night: '#14245a', gold: '#ffd27a' } as const;

/** 0 before `from`, 1 after `to`, straight in between. */
export const part = (t: number, from: number, to: number): number => clamp((t - from) / (to - from));

/** A spring from 0 to 1 that swings past its goal a little and settles. `t` is in seconds. */
export function spring(t: number, speed = 15, calm = 0.56): number {
  if (t <= 0) return 0;
  const swing = speed * Math.sqrt(1 - calm * calm);
  return 1 - Math.exp(-calm * speed * t) * (Math.cos(swing * t) + ((calm * speed) / swing) * Math.sin(swing * t));
}

export function rounded(x: number, y: number, w: number, h: number, r: number): Path2D {
  const path = new Path2D();
  path.roundRect(x, y, w, h, r);
  return path;
}

/** Light that adds up, for lamps, sparks and magic. */
export function glow(ctx: Ctx, x: number, y: number, radius: number, colour: string, alpha: number): void {
  if (alpha <= 0.003 || radius <= 0) return;
  const light = ctx.createRadialGradient(x, y, 0, x, y, radius);
  light.addColorStop(0, `rgba(${colour}, ${alpha})`);
  light.addColorStop(0.35, `rgba(${colour}, ${alpha * 0.42})`);
  light.addColorStop(1, `rgba(${colour}, 0)`);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = light;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  ctx.restore();
}

/** Snow that lies on the upper edge of a sign or a card. */
export function snowCap(ctx: Ctx, x: number, y: number, width: number, depth: number): void {
  const bumps = Math.max(3, Math.round(width / 92));
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(x, y + depth * 0.5);
  for (let i = 0; i < bumps; i += 1) {
    const left = x + (width * i) / bumps;
    const right = x + (width * (i + 1)) / bumps;
    ctx.quadraticCurveTo((left + right) / 2, y + depth * (i % 2 ? 0.95 : 1.5), right, y + depth * 0.5);
  }
  ctx.quadraticCurveTo(x + width + depth * 0.2, y - depth * 0.55, x + width - depth * 1.4, y - depth * 0.5);
  ctx.lineTo(x + depth * 1.4, y - depth * 0.5);
  ctx.quadraticCurveTo(x - depth * 0.2, y - depth * 0.55, x, y + depth * 0.5);
  ctx.fill();
}
