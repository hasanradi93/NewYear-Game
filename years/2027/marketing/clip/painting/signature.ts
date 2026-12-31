import { brand } from '@shared/configuration/brand';
import { WIDTH } from '../timeline';
import { COLOUR, type Ctx } from './paint';

/** Who made it, in small letters on the snow. `show` goes from 0 to 1. */
export function drawSignature(ctx: Ctx, show: number, y = 1556): void {
  if (show <= 0) return;
  ctx.save();
  ctx.globalAlpha = show;
  ctx.textAlign = 'center';
  ctx.fillStyle = COLOUR.ink;
  ctx.font = "800 31px 'Alegreya Sans'";
  ctx.fillText(`${brand.signature}  ·  ${brand.studio}`, WIDTH / 2, y + (1 - show) * 16);
  ctx.restore();
}
