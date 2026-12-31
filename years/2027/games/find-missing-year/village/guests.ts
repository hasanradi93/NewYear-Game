import { TAU } from '@shared/utilities/math';

/** Draws a shadow figure into a window. The window is a square from (0, 0) to (1, 1). `t` counts seconds. */
export type Guest = (ctx: CanvasRenderingContext2D, t: number) => void;

const dot = (ctx: CanvasRenderingContext2D, x: number, y: number, wide: number, tall = wide): void => {
  ctx.beginPath();
  ctx.ellipse(x, y, wide, tall, 0, 0, TAU);
  ctx.fill();
};

const triangle = (ctx: CanvasRenderingContext2D, ...points: readonly number[]): void => {
  ctx.beginPath();
  for (let i = 0; i < points.length; i += 2) ctx.lineTo(points[i]!, points[i + 1]!);
  ctx.fill();
};

const arm = (ctx: CanvasRenderingContext2D, fromX: number, fromY: number, toX: number, toY: number): void => {
  ctx.lineWidth = 0.09;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(fromX, fromY);
  ctx.lineTo(toX, toY);
  ctx.stroke();
};

/** Head and shoulders. */
const person = (ctx: CanvasRenderingContext2D, x: number, y: number, size = 1): void => {
  dot(ctx, x, y, 0.13 * size, 0.15 * size);
  dot(ctx, x, y + 0.42 * size, 0.2 * size, 0.29 * size);
  ctx.fillRect(x - 0.2 * size, y + 0.42 * size, 0.4 * size, 0.8);
};

/** Two people who dance through the living room. */
const dancers: Guest = (ctx, t) => {
  const x = 0.5 + Math.sin(t * 1.7) * 0.12;
  const lift = Math.abs(Math.sin(t * 3.4)) * 0.05;
  person(ctx, x - 0.17, 0.42 - lift, 0.85);
  dot(ctx, x - 0.2, 0.27 - lift, 0.065);
  person(ctx, x + 0.18, 0.36 - lift, 0.95);
  triangle(ctx, x + 0.08, 0.26 - lift, x + 0.28, 0.26 - lift, x + 0.18, 0.02 - lift);
  arm(ctx, x - 0.1, 0.66 - lift, x + 0.32 * Math.cos(t * 1.7), 0.56 - lift);
};

/** The cat of the house waits for midnight on the window sill. */
const cat: Guest = (ctx, t) => {
  const look = Math.sin(t * 1.3) * 0.03;
  dot(ctx, 0.5, 0.88, 0.2, 0.26);
  dot(ctx, 0.5 + look, 0.52, 0.17, 0.145);
  triangle(ctx, 0.35 + look, 0.48, 0.38 + look, 0.27, 0.5 + look, 0.42);
  triangle(ctx, 0.65 + look, 0.48, 0.62 + look, 0.27, 0.5 + look, 0.42);
  ctx.lineWidth = 0.07;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0.66, 0.98);
  ctx.quadraticCurveTo(0.95, 0.95, 0.86 + Math.sin(t * 2.6) * 0.07, 0.58);
  ctx.stroke();
};

/** Grandmother raises her cup. */
const grandmother: Guest = (ctx, t) => {
  const cheer = Math.max(0, Math.sin(t * 2.2)) * 0.16;
  person(ctx, 0.42, 0.44);
  dot(ctx, 0.42, 0.25, 0.085);
  arm(ctx, 0.56, 0.78, 0.78, 0.66 - cheer);
  ctx.fillRect(0.71, 0.5 - cheer, 0.15, 0.16);
};

/** So this is where the thieves have their party. */
const mice: Guest = (ctx, t) => {
  for (const [x, phase, size] of [[0.27, 0, 0.85], [0.7, 1.6, 1]] as const) {
    const y = 0.72 - Math.abs(Math.sin(t * 4 + phase)) * 0.14;
    dot(ctx, x, y, 0.15 * size, 0.14 * size);
    dot(ctx, x - 0.15 * size, y - 0.14 * size, 0.1 * size);
    dot(ctx, x + 0.15 * size, y - 0.14 * size, 0.1 * size);
    dot(ctx, x, y + 0.3 * size, 0.15 * size, 0.2 * size);
    triangle(ctx, x - 0.09 * size, y - 0.11 * size, x + 0.09 * size, y - 0.11 * size, x, y - 0.4 * size);
  }
};

/** A child who should be in bed jumps up and down. */
const child: Guest = (ctx, t) => {
  const jump = Math.abs(Math.sin(t * 3.6)) * 0.2;
  person(ctx, 0.5, 0.62 - jump, 0.85);
  triangle(ctx, 0.36, 0.56 - jump, 0.64, 0.56 - jump, 0.5, 0.3 - jump);
  dot(ctx, 0.5, 0.29 - jump, 0.05);
  arm(ctx, 0.38, 0.9 - jump, 0.2, 0.6 - jump * 1.4);
  arm(ctx, 0.62, 0.9 - jump, 0.8, 0.6 - jump * 1.4);
};

/** Who lives where. */
export const guests: Readonly<Record<string, Guest>> = { mint: dancers, sky: cat, mustard: grandmother, rose: mice, cabin: child };
