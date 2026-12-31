import { easeIn, easeInOut, easeOut } from '@shared/animations/easing';
import { lerp, TAU } from '@shared/utilities/math';
import { createRandom } from '@shared/utilities/random';
import { drawEnvelope } from '../../painting/envelope';
import { glow, part, spring, type Ctx } from '../../painting/paint';
import { drawFront } from './front';
import { LETTERS, START } from './plan';

const SCALE = 2.1;
/** All letters come out of the heart in the sky. */
const HEART = { x: 540, y: 672 } as const;
/** Where they lie in the end, so that every name can be read. `bow` is how far they swing to the side on their way. */
const PLACES = [
  { x: 586, y: 1046, turn: 0.05, bow: 150 },
  { x: 490, y: 872, turn: -0.045, bow: -170 },
  { x: 546, y: 698, turn: 0.02, bow: 110 },
] as const;
/** Seconds from the heart to the place. */
const FLIGHT = 0.45;
/** The letter that opens: how long it turns, and where it does so. */
const TURN = 0.46;
const OPEN = { x: 540, y: 850, scale: 2.7 } as const;
/** Seconds after the seal has cracked. */
const FLAP = [0.1, 0.4] as const;
const SLIDE = [0.22, 0.6] as const;

/** Golden dust, when a letter lands. */
function drawDust(ctx: Ctx, x: number, y: number, age: number, seed: number): void {
  if (age <= 0 || age >= 0.9) return;
  const random = createRandom(seed);
  for (let index = 0; index < 22; index += 1) {
    const angle = random.range(0, TAU);
    const far = random.range(250, 460) * easeOut(part(age, 0, 0.7));
    glow(ctx, x + Math.cos(angle) * far, y + Math.sin(angle) * far * 0.68 + age * age * 90, random.range(7, 24), '255, 218, 140', (1 - age / 0.9) * 0.95);
  }
}

/** One letter with its name in front. `leave` goes from 0 to 1 when it makes room. */
function drawFlight(ctx: Ctx, t: number, index: number, stamp: HTMLImageElement, leave: number): void {
  const { name, lands } = LETTERS[index]!;
  const place = PLACES[index]!;
  const age = t - lands;
  const way = spring(age + FLIGHT, 7.6, 0.72);
  if (way <= 0) return;
  const near = Math.min(1, way);
  const swing = Math.sin(near * Math.PI) * place.bow;
  const side = Math.sign(place.bow);
  ctx.save();
  ctx.translate(lerp(HEART.x, place.x, way) + swing + side * leave * 1000, lerp(HEART.y, place.y, way) - Math.abs(swing) * 0.18 + leave * 90);
  ctx.rotate(lerp(side * -0.9, place.turn, way) + side * leave * 0.45);
  ctx.scale(SCALE * lerp(0.06, 1, way), SCALE * lerp(0.06, 1, way));
  ctx.globalAlpha = part(age, -FLIGHT, -FLIGHT + 0.1);
  drawFront(ctx, name, stamp, near);
  ctx.restore();
  drawDust(ctx, place.x, place.y, age, 40 + index);
}

/** The last letter comes closer, turns its back to us, and its seal breaks. */
function drawOpening(ctx: Ctx, t: number, stamp: HTMLImageElement, seal: HTMLImageElement): void {
  const { name } = LETTERS[LETTERS.length - 1]!;
  const place = PLACES[PLACES.length - 1]!;
  const come = easeInOut(part(t, START.turn, START.turn + TURN));
  const side = Math.cos(come * Math.PI);
  const age = t - START.seal;
  const jolt = age > 0 ? Math.exp(-age * 9) * Math.sin(age * 46) * 9 : 0;
  const scale = lerp(SCALE, OPEN.scale, come) * (1 + 0.05 * easeInOut(part(age, 0.1, 0.6)));
  ctx.save();
  ctx.translate(lerp(place.x, OPEN.x, come) + jolt, lerp(place.y, OPEN.y, come) - Math.sin(come * Math.PI) * 40);
  ctx.rotate(lerp(place.turn, 0.012, come));
  ctx.scale(scale * Math.max(0.02, Math.abs(side)), scale);
  if (side > 0) drawFront(ctx, name, stamp);
  else {
    drawEnvelope(ctx, seal, {
      name,
      open: easeInOut(part(age, ...FLAP)),
      slide: easeOut(part(age, ...SLIDE)),
      broken: age,
      pulse: Math.sin(part(age, -0.16, 0) * Math.PI * 0.5) * -0.1,
    });
  }
  ctx.restore();
  const shine = easeIn(part(age, 0.16, 0.6));
  glow(ctx, OPEN.x, OPEN.y - 190, 300 + shine * 1500, '255, 222, 150', shine);
}

/** Three letters fly out of the heart and wait. Then the one for Mama opens. */
export function drawLetters(ctx: Ctx, t: number, stamps: readonly HTMLImageElement[], seal: HTMLImageElement): void {
  // The heart glows whenever it sends a letter.
  for (const { lands } of LETTERS) {
    const since = t - lands + FLIGHT;
    if (since > -0.1) glow(ctx, HEART.x, HEART.y, 520, '255, 120, 170', 0.6 * part(since, -0.1, 0.05) * Math.exp(-Math.max(0, since) * 4));
  }
  const leave = easeIn(part(t, START.turn - 0.04, START.turn + TURN));
  const last = LETTERS.length - 1;
  for (let index = 0; index < last; index += 1) if (leave < 1) drawFlight(ctx, t, index, stamps[index]!, leave);
  if (t < START.turn) drawFlight(ctx, t, last, stamps[last]!, 0);
  else drawOpening(ctx, t, stamps[last]!, seal);
}
