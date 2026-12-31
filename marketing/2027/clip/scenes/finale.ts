import { easeInOut, easeOut } from '@shared/animations/easing';
import { brand } from '@shared/configuration/brand';
import type { Backdrop } from '../painting/backdrop';
import { drawFireworks } from '../painting/fireworks';
import { COLOUR, part, type Ctx } from '../painting/paint';
import { beat, HEIGHT, START, WIDTH } from '../timeline';
import { drawWords } from '../painting/words';

export interface Finale {
  draw(ctx: Ctx, t: number): void;
}

/** Everybody meets around the golden year. The camera moves in slowly while fireworks open behind the mountains. */
export function createFinale(backdrop: Backdrop): Finale {
  const sky = document.createElement('canvas');
  sky.width = WIDTH;
  sky.height = HEIGHT;
  const night = sky.getContext('2d')!;

  const signature = (ctx: Ctx, age: number): void => {
    const show = easeOut(part(age, beat(3.4), beat(4.2)));
    if (show <= 0) return;
    ctx.save();
    ctx.globalAlpha = show;
    ctx.textAlign = 'center';
    ctx.fillStyle = COLOUR.ink;
    ctx.font = "800 31px 'Alegreya Sans'";
    ctx.fillText(`${brand.signature}  ·  ${brand.studio}`, WIDTH / 2, 1556 + (1 - show) * 16);
    ctx.restore();
  };

  return {
    draw(ctx, t) {
      const age = t - START.finale;
      night.clearRect(0, 0, WIDTH, HEIGHT);
      const light = drawFireworks(night, t);
      const come = easeOut(part(age, 0, 1.1));
      const drift = easeInOut(part(age, -0.5, START.end - START.finale + 0.6));
      backdrop.draw({ push: 0.13 - come * 0.1 + drift * 0.07, x: (0.5 - drift) * 0.034, y: (drift - 0.5) * 0.012, light: 0.12 + light * 0.75 }, sky);
      ctx.drawImage(backdrop.canvas, 0, 0);
      drawWords(ctx, { text: 'Happy New Year', y: 424, size: 118, age: age - 0.12, colour: '#fff4d6', pace: 0.12 });
      drawWords(ctx, { text: 'Play. Discover. Smile.', y: 1508, size: 62, age: age - beat(2), colour: COLOUR.berry, pace: beat(0.5), plain: true });
      signature(ctx, age);
    },
  };
}
