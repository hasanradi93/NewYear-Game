import { easeInOut, easeOut } from '@shared/animations/easing';
import type { Backdrop } from '../painting/backdrop';
import { drawFireworks } from '../painting/fireworks';
import { COLOUR, part, type Ctx } from '../painting/paint';
import { drawSignature } from '../painting/signature';
import { drawWords } from '../painting/words';
import { HEIGHT, WIDTH } from '../timeline';

export interface FinaleOptions {
  /** The words in the sky and the words on the snow. */
  title: string;
  claim: string;
  /** How long the finale lasts. */
  seconds: number;
  /** The rhythm of the story: turns beats into seconds. */
  beat(count: number): number;
}

export interface Finale {
  /** `age` is the time since the finale began, in seconds. */
  draw(ctx: Ctx, age: number): void;
}

/** Everybody meets around the golden year. The camera moves in slowly while fireworks open behind the mountains. */
export function createFinale(backdrop: Backdrop, { title, claim, seconds, beat }: FinaleOptions): Finale {
  const sky = document.createElement('canvas');
  sky.width = WIDTH;
  sky.height = HEIGHT;
  const night = sky.getContext('2d')!;

  return {
    draw(ctx, age) {
      night.clearRect(0, 0, WIDTH, HEIGHT);
      const light = drawFireworks(night, age);
      const come = easeOut(part(age, 0, 1.1));
      const drift = easeInOut(part(age, -0.5, seconds + 0.6));
      backdrop.draw({ push: 0.13 - come * 0.1 + drift * 0.07, x: (0.5 - drift) * 0.034, y: (drift - 0.5) * 0.012, light: 0.12 + light * 0.75 }, sky);
      ctx.drawImage(backdrop.canvas, 0, 0);
      drawWords(ctx, { text: title, y: 424, size: 118, age: age - 0.12, colour: '#fff4d6', pace: 0.12 });
      drawWords(ctx, { text: claim, y: 1508, size: 62, age: age - beat(2), colour: COLOUR.berry, pace: beat(0.5), plain: true });
      drawSignature(ctx, easeOut(part(age, beat(3.4), beat(4.2))));
    },
  };
}
