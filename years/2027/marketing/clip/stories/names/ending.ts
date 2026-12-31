import { easeInOut, easeOut } from '@shared/animations/easing';
import { drawFireworks } from '../../painting/fireworks';
import { COLOUR, glow, part, type Ctx } from '../../painting/paint';
import { drawSignature } from '../../painting/signature';
import { drawWords } from '../../painting/words';
import { WIDTH } from '../../timeline';
import type { Night } from './night';
import { beat, START } from './plan';

/** The place that does not move while the camera comes closer: the friends at the fire. */
const EYES = { x: 540, y: 1240 } as const;
/** The sparks fade between these heights, so that nothing crosses the numbers in the sky. */
const SPARKS = { from: 380, to: 560 } as const;

export interface Ending {
  /** `age` is the time since the ending began, in seconds. */
  draw(ctx: Ctx, age: number): Promise<void>;
}

/** The bird writes the new year into the sky, above two friends who lean on each other. */
export function createEnding(film: Night): Ending {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = SPARKS.to;
  const sky = canvas.getContext('2d')!;
  const fade = sky.createLinearGradient(0, SPARKS.from, 0, SPARKS.to);
  fade.addColorStop(0, '#000');
  fade.addColorStop(1, 'rgba(0, 0, 0, 0)');

  /** Returns how brightly the fireworks light up the snow. */
  const drawSparks = (ctx: Ctx, age: number): number => {
    sky.globalCompositeOperation = 'source-over';
    sky.clearRect(0, 0, WIDTH, SPARKS.to);
    const light = drawFireworks(sky, age);
    sky.globalCompositeOperation = 'destination-in';
    sky.fillStyle = fade;
    sky.fillRect(0, 0, WIDTH, SPARKS.to);
    ctx.drawImage(canvas, 0, 0);
    return light;
  };

  return {
    async draw(ctx, age) {
      const zoom = 1 + 0.035 * easeInOut(part(age, 0, START.end - START.finale));
      ctx.save();
      ctx.translate(EYES.x, EYES.y);
      ctx.scale(zoom, zoom);
      ctx.translate(-EYES.x, -EYES.y);
      await film.draw(ctx, age);
      ctx.restore();
      glow(ctx, 540, 1560, 1000, '255, 206, 150', drawSparks(ctx, age) * 0.2);
      drawWords(ctx, { text: 'Happy New Year', y: 396, size: 117, age: age - 0.12, colour: '#fff4d6', pace: 0.12 });
      drawWords(ctx, { text: 'Send yours before midnight.', y: 1500, size: 66, age: age - beat(2), colour: COLOUR.berry, pace: beat(0.4), plain: true });
      drawSignature(ctx, easeOut(part(age, beat(4.4), beat(5.4))));
    },
  };
}
