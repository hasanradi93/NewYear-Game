import { easeIn, easeInOut, easeOut } from '@shared/animations/easing';
import { lerp } from '@shared/utilities/math';
import { drawEnvelope } from '../../painting/envelope';
import { glow, part, spring, type Ctx } from '../../painting/paint';
import { WIDTH } from '../../timeline';
import { START } from './plan';

const SCALE = 2.6;
const PLACE = { x: WIDTH / 2, y: 868 };
/** Seconds after the seal has cracked. */
const FLAP = [0.12, 0.44] as const;
const SLIDE = [0.24, 0.64] as const;

/** The letter falls out of the sky, waits, breaks open and shines. */
export function drawLetter(ctx: Ctx, t: number, seal: HTMLImageElement): void {
  const land = spring(t + 0.1, 8.5, 0.5);
  const age = t - START.seal;
  const float = Math.sin(t * 2.4) * 7;
  const jolt = age > 0 ? Math.exp(-age * 9) * Math.sin(age * 46) * 9 : 0;

  ctx.save();
  ctx.translate(PLACE.x + jolt, lerp(40, PLACE.y, land) + float);
  ctx.rotate(lerp(-0.5, 0.012, land) + Math.sin(t * 1.7) * 0.012);
  const zoom = SCALE * (1 + 0.05 * easeInOut(part(age, 0.1, 0.6)));
  ctx.scale(zoom, zoom);
  drawEnvelope(ctx, seal, {
    name: 'For you',
    open: easeInOut(part(age, ...FLAP)),
    slide: easeOut(part(age, ...SLIDE)),
    broken: age,
    pulse: Math.sin(part(t, 1.15, 1.6) * Math.PI) * 0.13 + Math.sin(part(t, 1.66, START.seal) * Math.PI * 0.5) * -0.12,
  });
  ctx.restore();

  const shine = easeIn(part(age, 0.16, 0.62));
  glow(ctx, PLACE.x, PLACE.y - 190, 300 + shine * 1500, '255, 222, 150', shine);
}
