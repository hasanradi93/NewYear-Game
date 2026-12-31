import { createRandom } from '@shared/utilities/random';
import { TAU } from '@shared/utilities/math';
import { glow, part, type Ctx } from './paint';
import { beats } from '../timeline';

interface Burst {
  /** Seconds after the finale begins. */
  at: number;
  x: number;
  y: number;
  power: number;
  colours: [string, string];
  shape?: 'ball' | 'heart' | 'star';
}

const beat = beats(96);
const GOLD = '255, 186, 66';
const RED = '255, 74, 66';
const MINT = '64, 226, 150';
const BLUE = '92, 156, 255';
const PINK = '255, 104, 190';

const BURSTS: Burst[] = [
  { at: 0, x: 540, y: 250, power: 1150, colours: [GOLD, RED] },
  { at: beat(0.75), x: 190, y: 330, power: 820, colours: [BLUE, PINK] },
  { at: beat(1.5), x: 880, y: 300, power: 900, colours: [PINK, GOLD], shape: 'heart' },
  { at: beat(2.5), x: 330, y: 210, power: 940, colours: [MINT, GOLD] },
  { at: beat(3.2), x: 760, y: 200, power: 1020, colours: [GOLD, RED], shape: 'star' },
  { at: beat(4), x: 160, y: 420, power: 760, colours: [RED, GOLD] },
  { at: beat(4.6), x: 930, y: 400, power: 820, colours: [BLUE, MINT] },
  { at: beat(5.3), x: 540, y: 220, power: 1200, colours: [GOLD, PINK] },
  { at: beat(6), x: 230, y: 260, power: 900, colours: [PINK, RED], shape: 'heart' },
  { at: beat(6.7), x: 850, y: 250, power: 940, colours: [MINT, BLUE] },
];

const SPARKS = 110;
const LIFE = 2;
const DRAG = 2.9;
const TRAIL = 0.13;

function direction(shape: Burst['shape'], t: number, spread: number): [number, number] {
  const a = t * TAU;
  if (shape === 'heart') return [(16 * Math.sin(a) ** 3) / 17, -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 17];
  if (shape === 'star') {
    const r = 0.5 + 0.5 * Math.abs(((t * 5) % 1) * 2 - 1);
    return [Math.sin(a) * r, -Math.cos(a) * r];
  }
  return [Math.cos(a) * spread, Math.sin(a) * spread];
}

/** Sparks slow down in the air and sink a little. */
const travel = (age: number): number => (1 - Math.exp(-DRAG * age)) / DRAG;

function drawBurst(ctx: Ctx, burst: Burst, age: number, seed: number): void {
  const random = createRandom(seed);
  const left = 1 - age / LIFE;
  glow(ctx, burst.x, burst.y, burst.power * 0.62, burst.colours[0], 0.75 * Math.exp(-age * 4.5));
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < SPARKS; i += 1) {
    const [dx, dy] = direction(burst.shape, i / SPARKS, i % 3 ? random.range(0.86, 1) : random.range(0.35, 0.7));
    const flicker = left < 0.55 ? 0.55 + 0.45 * Math.sin(age * 38 + i * 2.1) : 1;
    const colour = burst.colours[i % 3 ? 0 : 1];
    const place = (time: number): [number, number] => [burst.x + dx * burst.power * travel(time), burst.y + dy * burst.power * travel(time) + 74 * time * time];
    const [x, y] = place(age);
    const [px, py] = place(Math.max(0, age - TRAIL * (0.5 + left)));
    const width = random.range(5, 9) * (0.35 + 0.65 * left);
    ctx.globalAlpha = Math.min(1, left * 1.7) * flicker;
    ctx.strokeStyle = `rgb(${colour})`;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 246, 220, 0.95)';
    ctx.beginPath();
    ctx.arc(x, y, width * 0.42, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

/** `since` is the time since the first burst, in seconds. Returns how brightly the sky lights up the snow, 0 to 1. */
export function drawFireworks(ctx: Ctx, since: number): number {
  let light = 0;
  BURSTS.forEach((burst, index) => {
    const age = since - burst.at;
    if (age >= 0 && age < LIFE) {
      drawBurst(ctx, burst, age, 500 + index);
      light = Math.max(light, Math.exp(-age * 3.4));
    } else if (age < 0 && age > -0.6 && index !== 0) {
      const climb = 1 - (1 - part(age, -0.6, 0)) ** 2;
      const y = 1050 + (burst.y - 1050) * climb;
      glow(ctx, burst.x, y, 34, GOLD, 1);
      glow(ctx, burst.x, y + 60, 76, GOLD, 0.35);
    }
  });
  return light;
}
